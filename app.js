import UI from './js/ui.js';
import AuthService from './js/auth.js';
import StorageService from './js/storage.js';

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
        } else if (path === '/login') {
            UI.renderLogin();
            this.handleLoginSubmit();
        } else if (path === '/register') {
            UI.renderRegister();
            this.handleRegisterSubmit();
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
                status: 'registration_open' // Automatically open for MVP
            };

            try {
                const tournament = StorageService.saveTournament(data);
                UI.showNotification('Tournament created successfully!');
                this.navigateTo(`/tournaments/${tournament.id}`);
            } catch (err) {
                UI.showNotification(err.message, 'error');
            }
        });
    },

    // Bridge for Tournament Detail
    renderTournamentDetail(id) {
        const t = StorageService.getTournamentById(id);
        if (!t) {
            UI.app.innerHTML = '<h1>Tournament Not Found</h1>';
            return;
        }
        
        // This is a bridge until UI.js is updated with renderTournamentDetail
        UI.app.innerHTML = `
            <div class="fade-in">
                <div style="margin-bottom:32px;">
                    <a href="/" class="nav-link" style="display:inline-flex;align-items:center;gap:8px;margin-bottom:16px;" data-link>
                        <i data-lucide="arrow-left" style="width:18px;"></i> Back to Home
                    </a>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <h1 style="font-size:3rem;">${t.name}</h1>
                        <span class="badge badge-${t.status}">${t.status}</span>
                    </div>
                    <p style="color:var(--text-secondary);font-size:1.1rem;margin-top:8px;">${t.description}</p>
                </div>

                <div style="display:grid;grid-template-columns: 2fr 1fr; gap:32px;">
                    <div class="glass-card">
                        <h3>Match Bracket</h3>
                        <div style="padding:40px;text-align:center;color:var(--text-muted);">
                            <i data-lucide="layout" style="width:40px;height:40px;margin-bottom:16px;"></i>
                            <p>Matches will appear here once the tournament starts.</p>
                        </div>
                    </div>

                    <div style="display:flex;flex-direction:column;gap:24px;">
                        <div class="glass-card">
                            <h3>Info</h3>
                            <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px;">
                                <div style="display:flex;align-items:center;gap:12px;color:var(--text-secondary);">
                                    <i data-lucide="calendar" style="width:18px;"></i>
                                    <span>${new Date(t.start_date).toDateString()}</span>
                                </div>
                                <div style="display:flex;align-items:center;gap:12px;color:var(--text-secondary);">
                                    <i data-lucide="map-pin" style="width:18px;"></i>
                                    <span>${t.venue}</span>
                                </div>
                                <div style="display:flex;align-items:center;gap:12px;color:var(--text-secondary);">
                                    <i data-lucide="settings" style="width:18px;"></i>
                                    <span>Format: ${t.format.replace('_', ' ')}</span>
                                </div>
                            </div>
                        </div>

                        <div class="glass-card">
                            <h3>Participants (${t.participants.length} / ${t.max_participants})</h3>
                            <div style="margin-top:16px;">
                                ${t.participants.length > 0 ? '' : '<p style="color:var(--text-muted);">No participants yet.</p>'}
                                <button class="btn btn-primary" style="width:100%;margin-top:16px;">Join Tournament</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
    }
};

App.init();
export default App;
