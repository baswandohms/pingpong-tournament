/**
 * Storage Utility for Pingpong Tournament Management
 * Handles all interactions with LocalStorage
 */

const STORAGE_KEYS = {
    USERS: 'pptm_users',
    TOURNAMENTS: 'pptm_tournaments',
    CURRENT_USER: 'pptm_current_user'
};

const StorageService = {
    // Generic Get
    _get(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    },

    // Generic Set
    _set(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    // USERS
    getUsers() {
        return this._get(STORAGE_KEYS.USERS);
    },

    saveUser(user) {
        const users = this.getUsers();
        // Simple check for existing user
        if (users.find(u => u.email === user.email)) {
            throw new Error('User with this email already exists');
        }
        
        const newUser = {
            id: crypto.randomUUID(),
            ...user,
            created_at: new Date().toISOString()
        };
        
        users.push(newUser);
        this._set(STORAGE_KEYS.USERS, users);
        return newUser;
    },

    // AUTH
    getCurrentUser() {
        const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        return user ? JSON.parse(user) : null;
    },

    setCurrentUser(user) {
        if (user) {
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        } else {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
    },

    // TOURNAMENTS
    getTournaments() {
        return this._get(STORAGE_KEYS.TOURNAMENTS);
    },

    saveTournament(tournament) {
        const tournaments = this.getTournaments();
        const currentUser = this.getCurrentUser();
        
        if (!currentUser) throw new Error('You must be logged in to create a tournament');

        const newTournament = {
            id: crypto.randomUUID(),
            organizer_id: currentUser.id,
            status: 'draft',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            participants: [],
            ...tournament
        };

        tournaments.push(newTournament);
        this._set(STORAGE_KEYS.TOURNAMENTS, tournaments);
        return newTournament;
    },

    getTournamentById(id) {
        const tournaments = this.getTournaments();
        return tournaments.find(t => t.id === id);
    },

    updateTournament(id, updates) {
        let tournaments = this.getTournaments();
        const index = tournaments.findIndex(t => t.id === id);
        
        if (index === -1) throw new Error('Tournament not found');
        
        tournaments[index] = {
            ...tournaments[index],
            ...updates,
            updated_at: new Date().toISOString()
        };
        
        this._set(STORAGE_KEYS.TOURNAMENTS, tournaments);
        return tournaments[index];
    },

    // PARTICIPANTS
    joinTournament(tournamentId, userId) {
        const tournament = this.getTournamentById(tournamentId);
        if (!tournament) throw new Error('Tournament not found');
        
        if (tournament.participants.some(p => p.user_id === userId)) {
            throw new Error('You are already registered for this tournament');
        }

        if (tournament.participants.length >= tournament.max_participants) {
            throw new Error('Tournament is full');
        }

        const participant = {
            id: crypto.randomUUID(),
            user_id: userId,
            status: 'pending',
            registered_at: new Date().toISOString()
        };

        tournament.participants.push(participant);
        this.updateTournament(tournamentId, { participants: tournament.participants });
        return participant;
    },

    updateParticipantStatus(tournamentId, participantId, status) {
        const tournament = this.getTournamentById(tournamentId);
        const p = tournament.participants.find(p => p.id === participantId);
        if (p) {
            p.status = status;
            this.updateTournament(tournamentId, { participants: tournament.participants });
        }
    },

    // MATCHES
    saveMatches(tournamentId, matches) {
        this.updateTournament(tournamentId, { matches });
    },

    updateMatch(tournamentId, matchId, updates) {
        const tournament = this.getTournamentById(tournamentId);
        const match = tournament.matches.find(m => m.id === matchId);
        if (!match) throw new Error('Match not found');

        Object.assign(match, updates);
        this.updateTournament(tournamentId, { matches: tournament.matches });
        return match;
    },

    // GLOBAL STATS
    getUserStats(userId) {
        const tournaments = this.getTournaments();
        const stats = {
            played: 0,
            won: 0,
            lost: 0,
            tournaments_won: 0,
            matches: []
        };

        tournaments.forEach(t => {
            if (t.status === 'completed' && t.matches.length > 0) {
                // Check if user won the tournament (Winner of the last match)
                const finalMatch = t.matches[t.matches.length - 1];
                if (finalMatch.winner_id === userId) stats.tournaments_won++;
            }

            t.matches.forEach(m => {
                if (m.status !== 'completed') return;
                
                const isPlayer1 = m.player1_id === userId;
                const isPlayer2 = m.player2_id === userId;

                if (isPlayer1 || isPlayer2) {
                    stats.played++;
                    if (m.winner_id === userId) stats.won++;
                    else stats.lost++;

                    stats.matches.push({
                        tournament_name: t.name,
                        opponent_id: isPlayer1 ? m.player2_id : m.player1_id,
                        score: m.score,
                        result: m.winner_id === userId ? 'W' : 'L',
                        date: t.updated_at
                    });
                }
            });
        });

        stats.win_rate = stats.played > 0 ? (stats.won / stats.played * 100).toFixed(1) : 0;
        return stats;
    },

    getGlobalLeaderboard() {
        const users = this.getUsers();
        const leaderboard = users.map(user => {
            const stats = this.getUserStats(user.id);
            return {
                ...user,
                ...stats,
                score: (stats.won * 10) + (stats.tournaments_won * 50) // Simple weighting
            };
        });

        // Filter out users with 0 games to keep leaderboard clean
        return leaderboard
            .filter(u => u.played > 0)
            .sort((a, b) => b.won - a.won || b.win_rate - a.win_rate);
    }
};

export default StorageService;
