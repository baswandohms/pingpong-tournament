import UI from './js/ui.js';
import AuthService from './js/auth.js';
import StorageService from './js/storage.js';
import BracketService from './js/bracket.js';

const App = {
    init() {
        UI.init();
        this.router();

        // Single Page Routing
        window.addEventListener('popstate', () => this.router());
        document.body.addEventListener('click', e => {
            if (e.target.matches('[data-link]')) {
                e.preventDefault();
                this.navigateTo(e.target.href);
            }
        });
    },

    navigateTo(url) {
        history.pushState(null, null, url);
        this.router();
    },

    router() {
        const path = window.location.pathname;
        UI.showLoader();

        // Simple Router
        if (path === '/' || path === '/index.html') {
            UI.renderLandingPage();
            this.handleSearchAndFilter();
        } else if (path === '/login') {
            UI.renderLogin();
            this.handleLoginSubmit();
        } else if (path === '/register') {
            UI.renderRegister();
            this.handleRegisterSubmit();
        } else if (path === '/leaderboard') {
            UI.renderLeaderboard();
        } else if (path === '/dashboard') {
            UI.renderDashboard();
        } else if (path.startsWith('/profile/')) {
            const userId = path.split('/')[2];
            UI.renderProfile(userId);
        } else if (path === '/tournaments/create') {
            UI.renderTournamentCreate();
            this.handleTournamentCreateSubmit();
        } else if (path.startsWith('/tournaments/')) {
            const id = path.split('/')[2];
            this.renderTournamentDetail(id);
        } else {
            UI.app.innerHTML = '<h1>404 - Not Found</h1>';
        }
        
        UI.renderNavbar();
    },

    handleSearchAndFilter() {
        const searchInput = document.getElementById('tournament-search');
        const filterSelect = document.getElementById('status-filter');
        const listContainer = document.getElementById('tournament-list');

        if (!searchInput || !filterSelect || !listContainer) return;

        const performFilter = () => {
            const query = searchInput.value.toLowerCase();
            const status = filterSelect.value;
            
            const filtered = StorageService.getTournaments().filter(t => {
                const matchesSearch = t.name.toLowerCase().includes(query) || 
                                     t.venue.toLowerCase().includes(query) ||
                                     t.description.toLowerCase().includes(query);
                const matchesStatus = status === 'all' || t.status === status;
                return matchesSearch && matchesStatus && t.status !== 'draft';
            });

            listContainer.innerHTML = UI.renderTournamentList(filtered);
            lucide.createIcons();
        };

        searchInput.addEventListener('input', performFilter);
        filterSelect.addEventListener('change', performFilter);
    },

    // --- Form Handlers ---

    handleLoginSubmit() {
        const form = document.getElementById('login-form');
        if (!form) return;
        form.addEventListener('submit', e => {
            e.preventDefault();
            const email = form.email.value;
            const password = form.password.value;
            
            try {
                AuthService.login(email, password);
                UI.showNotification('Welcome back!');
                this.navigateTo('/');
            } catch (err) {
                UI.showNotification(err.message, 'error');
            }
        });
    },

    handleRegisterSubmit() {
        const form = document.getElementById('register-form');
        if (!form) return;
        form.addEventListener('submit', e => {
            e.preventDefault();
            const name = form.name.value;
            const email = form.email.value;
            const password = form.password.value;

            try {
                AuthService.register(name, email, password);
                UI.showNotification('Account created successfully!');
                this.navigateTo('/');
            } catch (err) {
                UI.showNotification(err.message, 'error');
            }
        });
    },

    handleTournamentCreateSubmit() {
        const form = document.getElementById('tournament-form');
        if (!form) return;
        form.addEventListener('submit', e => {
            e.preventDefault();
            const data = {
                name: form.name.value,
                description: form.description.value,
                venue: form.venue.value,
                start_date: form.start_date.value,
                format: form.format.value,
                max_participants: parseInt(form.max_participants.value),
                num_groups: form.num_groups ? parseInt(form.num_groups.value) : 0,
                status: 'registration_open',
                matches: []
            };

            try {
                const tournament = StorageService.saveTournament(data);
                UI.showNotification('Tournament created successfully!');
                this.navigateTo(`/tournaments/${tournament.id}`);
            } catch (err) {
                UI.showNotification(err.message, 'error');
            }
        });

        // Format toggle
        const formatSelect = document.getElementById('format');
        const groupsConfig = document.getElementById('groups-config');
        if (formatSelect && groupsConfig) {
            formatSelect.addEventListener('change', () => {
                groupsConfig.style.display = formatSelect.value === 'hybrid' ? 'block' : 'none';
            });
        }
    },

    // --- Tournament Detail Flow ---
    
    renderTournamentDetail(id, tab = 'info') {
        UI.renderTournamentDetail(id, tab);
        this.attachTournamentEvents(id, tab);
    },

    attachTournamentEvents(id, tab) {
        // Tab switching
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const newTab = btn.getAttribute('data-tab');
                this.renderTournamentDetail(id, newTab);
            });
        });

        // Join Tournament
        const joinBtn = document.getElementById('join-btn');
        if (joinBtn) {
            joinBtn.addEventListener('click', () => {
                const user = AuthService.getUser();
                if (!user) {
                    UI.showNotification('Please login to join', 'error');
                    this.navigateTo('/login');
                    return;
                }
                try {
                    StorageService.joinTournament(id, user.id);
                    UI.showNotification('Registration pending approval');
                    this.renderTournamentDetail(id, 'participants');
                } catch (err) {
                    UI.showNotification(err.message, 'error');
                }
            });
        }

        // Start Tournament (Manager)
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                const tournament = StorageService.getTournamentById(id);
                const approvedParticipants = tournament.participants.filter(p => p.status === 'approved');
                
                if (approvedParticipants.length < 2) {
                    UI.showNotification('Need at least 2 approved participants to start', 'error');
                    return;
                }

                try {
                    let matches = [];
                    let groups = [];
                    
                    if (tournament.format === 'hybrid') {
                        const result = BracketService.generateHybrid(approvedParticipants, tournament.num_groups);
                        matches = result.matches;
                        groups = result.groups;
                    } else if (tournament.format === 'round_robin') {
                        matches = BracketService.generateRoundRobin(approvedParticipants);
                    } else {
                        matches = BracketService.generateSingleElimination(approvedParticipants);
                    }
                    
                    StorageService.updateTournament(id, { 
                        status: 'ongoing',
                        matches: matches,
                        groups: groups
                    });
                    UI.showNotification(`Tournament started! ${tournament.format.replace('_', ' ')} generated.`);
                    this.renderTournamentDetail(id, 'bracket');
                } catch (err) {
                    UI.showNotification(err.message, 'error');
                }
            });
        }

        // Participant Actions (Approve/Reject)
        if (tab === 'participants') {
            document.querySelectorAll('.approve-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    StorageService.updateParticipantStatus(id, btn.dataset.id, 'approved');
                    this.renderTournamentDetail(id, 'participants');
                });
            });
            document.querySelectorAll('.reject-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    StorageService.updateParticipantStatus(id, btn.dataset.id, 'rejected');
                    this.renderTournamentDetail(id, 'participants');
                });
            });
        }

        // Bracket Actions (Open Match Score)
        if (tab === 'bracket') {
            document.querySelectorAll('.match-box.clickable').forEach(box => {
                box.addEventListener('click', () => {
                    const matchId = box.dataset.matchId;
                    const tournament = StorageService.getTournamentById(id);
                    const match = tournament.matches.find(m => m.id === matchId);
                    
                    if (match.player1_id && match.player2_id) {
                        UI.renderMatchScoreModal(match, tournament);
                        this.handleScoreSubmit(id, matchId);
                    }
                });
            });
        }

        // Hybrid Promote Action
        const promoteBtn = document.getElementById('promote-btn');
        if (promoteBtn) {
            promoteBtn.addEventListener('click', () => {
                const tournament = StorageService.getTournamentById(id);
                // Check if all group matches are done
                const groupsCompleted = tournament.matches.every(m => m.status === 'completed');
                if (!groupsCompleted) {
                    UI.showNotification('All group matches must be completed first', 'error');
                    return;
                }

                try {
                    const knockoutMatches = BracketService.promoteToKnockout(tournament, 2); // Default to top 2 advancing
                    const updatedMatches = [...tournament.matches, ...knockoutMatches];
                    StorageService.updateTournament(id, { matches: updatedMatches });
                    UI.showNotification('Knockout Stage generated!');
                    this.renderTournamentDetail(id, 'bracket');
                } catch (err) {
                    UI.showNotification(err.message, 'error');
                }
            });
        }
    },

    handleScoreSubmit(tournamentId, matchId) {
        const form = document.getElementById('score-form');
        if (!form) return;
        
        form.addEventListener('submit', e => {
            e.preventDefault();
            const s1 = parseInt(form.p1_score.value);
            const s2 = parseInt(form.p2_score.value);
            
            if (s1 === s2) {
                UI.showNotification('Scores cannot be equal', 'error');
                return;
            }

            const tournament = StorageService.getTournamentById(tournamentId);
            const match = tournament.matches.find(m => m.id === matchId);
            const winnerId = s1 > s2 ? match.player1_id : match.player2_id;
            
            try {
                // Update current match
                match.score = `${s1}-${s2}`;
                match.winner_id = winnerId;
                match.status = 'completed';

                // Advance winner (only for elimination formats)
                let updatedMatches = tournament.matches;
                let isFinal = false;

                if (tournament.format === 'single_elim') {
                    updatedMatches = BracketService.advanceWinner(tournament.matches, match, winnerId);
                    isFinal = !match.next_match_id;
                } else if (tournament.format === 'round_robin') {
                    // Check if all matches in round robin are completed
                    const allCompleted = updatedMatches.every(m => m.status === 'completed');
                    isFinal = allCompleted;
                }
                
                const status = isFinal ? 'completed' : 'ongoing';

                StorageService.updateTournament(tournamentId, { 
                    matches: updatedMatches,
                    status: status
                });

                document.querySelector('.modal-overlay').remove();
                UI.showNotification(isFinal ? 'Tournament finished!' : 'Match score updated');
                this.renderTournamentDetail(tournamentId, 'bracket');
            } catch (err) {
                UI.showNotification(err.message, 'error');
            }
        });
    }
};

App.init();
export default App;
