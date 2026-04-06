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
    }
};

export default StorageService;
