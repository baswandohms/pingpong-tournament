import StorageService from './storage.js';

const AuthService = {
    // Register
    register(name, email, password) {
        if (!name || !email || !password) throw new Error('All fields are required');
        
        const existingUsers = StorageService.getUsers();
        if (existingUsers.some(u => u.email === email)) {
            throw new Error('User with this email already exists');
        }

        const newUser = {
            name,
            email,
            password, // Note: In a real app, hash password. For MVP, store as is.
            avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
            created_at: new Date().toISOString()
        };

        const savedUser = StorageService.saveUser(newUser);
        StorageService.setCurrentUser(savedUser);
        return savedUser;
    },

    // Login
    login(email, password) {
        if (!email || !password) throw new Error('Email and password are required');

        const users = StorageService.getUsers();
        const user = users.find(u => u.email === email && u.password === password);
        
        if (!user) {
            throw new Error('Invalid email or password');
        }

        StorageService.setCurrentUser(user);
        return user;
    },

    // Logout
    logout() {
        StorageService.setCurrentUser(null);
    },

    // Get current auth state
    isAuthenticated() {
        return !!StorageService.getCurrentUser();
    },

    // Get current user details
    getUser() {
        return StorageService.getCurrentUser();
    }
};

export default AuthService;
