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
    }
};

export default StorageService;
