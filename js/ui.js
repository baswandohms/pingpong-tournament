import AuthService from './auth.js';
import StorageService from './storage.js';

const UI = {
    // Selectors
    app: document.getElementById('app'),
    navLinks: document.getElementById('nav-links'),
    authActions: document.getElementById('auth-actions'),
    notificationContainer: document.getElementById('notification-container'),

    init() {
        this.renderNavbar();
        window.addEventListener('scroll', () => {
            const header = document.getElementById('header');
            if (window.scrollY > 50) header.classList.add('scrolled');
            else header.classList.remove('scrolled');
        });
    },

    // --- Helpers ---
    
    showNotification(message, type = 'success') {
        const id = Date.now();
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.id = `notif-${id}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()" style="background:none;border:none;color:white;cursor:pointer;">
                <i data-lucide="x" style="width:18px;"></i>
            </button>
        `;
        this.notificationContainer.appendChild(notification);
        lucide.createIcons();
        
        setTimeout(() => {
            const el = document.getElementById(`notif-${id}`);
            if (el) el.remove();
        }, 5000);
    },

    renderNavbar() {
        const user = AuthService.getUser();
        
        // Navigation Links
        this.navLinks.innerHTML = `
            <a href="/" class="nav-link ${window.location.pathname === '/' ? 'active' : ''}" data-link>Home</a>
            ${user ? `<a href="/dashboard" class="nav-link" data-link>My Tournaments</a>` : ''}
        `;

        // Auth Actions
        if (user) {
            this.authActions.innerHTML = `
                <div class="user-profile">
                    <img src="${user.avatar_url}" alt="${user.name}" style="width:32px;height:32px;border-radius:50%;border:2px solid var(--accent-primary);">
                    <span style="font-weight:600;font-size:0.9rem;">${user.name}</span>
                </div>
                <button id="logout-btn" class="btn btn-secondary" style="padding:8px 16px;font-size:0.85rem;">Logout</button>
            `;
            document.getElementById('logout-btn').addEventListener('click', () => {
                AuthService.logout();
                window.location.href = '/';
            });
        } else {
            this.authActions.innerHTML = `
                <a href="/login" class="nav-link" data-link>Login</a>
                <a href="/register" class="btn btn-primary" style="padding:8px 20px;font-size:0.85rem;" data-link>Sign Up</a>
            `;
        }
        
        lucide.createIcons();
    },

    showLoader() {
        this.app.innerHTML = `
            <div class="loader-container">
                <div class="loader"></div>
            </div>
        `;
    },

    // --- Views ---

    renderLandingPage() {
        const tournaments = StorageService.getTournaments().filter(t => t.status !== 'draft');
        
        this.app.innerHTML = `
            <section class="hero fade-in">
                <h1 class="hero-title">Elevate Your <span class="text-gradient">Pingpong</span> Game</h1>
                <p class="hero-subtitle">The ultimate platform for creating, managing, and tracking table tennis tournaments. From brackets to live scores, we've got you covered.</p>
                <div class="hero-actions">
                    <a href="/tournaments/create" class="btn btn-primary" data-link>Start a Tournament</a>
                    <a href="#tournaments" class="btn btn-secondary">Browse Tournaments</a>
                </div>
            </section>

            <section id="tournaments" class="fade-in" style="margin-top:80px;">
                <div class="section-header">
                    <h2>Latest Tournaments</h2>
                    <div class="filters">
                        <!-- Add filters here later -->
                    </div>
                </div>
                
                ${tournaments.length > 0 ? `
                    <div class="tournament-grid">
                        ${tournaments.map(t => this.createTournamentCard(t)).join('')}
                    </div>
                ` : `
                    <div class="glass-card" style="text-align:center;padding:60px;">
                        <i data-lucide="trophy" style="width:48px;height:48px;color:var(--text-muted);margin-bottom:16px;"></i>
                        <p style="color:var(--text-secondary);">No public tournaments yet. Why not start one?</p>
                    </div>
                `}
            </section>
        `;
        lucide.createIcons();
    },

    createTournamentCard(t) {
        const organizer = StorageService.getUsers().find(u => u.id === t.organizer_id);
        const date = new Date(t.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        
        return `
            <div class="glass-card tournament-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <span class="badge badge-${t.status}">${t.status}</span>
                    <i data-lucide="more-vertical" style="color:var(--text-muted);cursor:pointer;"></i>
                </div>
                <div class="card-content">
                    <h3 style="font-size:1.4rem;margin-bottom:4px;">${t.name}</h3>
                    <div class="info-row">
                        <i data-lucide="calendar" style="width:16px;"></i>
                        <span>${date}</span>
                    </div>
                    <div class="info-row">
                        <i data-lucide="map-pin" style="width:16px;"></i>
                        <span>${t.venue}</span>
                    </div>
                    <div class="info-row">
                        <i data-lucide="users" style="width:16px;"></i>
                        <span>${t.participants.length} / ${t.max_participants} Participants</span>
                    </div>
                    <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--glass-border);display:flex;align-items:center;gap:10px;">
                        <img src="${organizer?.avatar_url}" style="width:24px;height:24px;border-radius:50%;">
                        <span style="font-size:0.85rem;color:var(--text-secondary);">by ${organizer?.name}</span>
                    </div>
                    <a href="/tournaments/${t.id}" class="btn btn-secondary" style="width:100%;margin-top:16px;" data-link>View Details</a>
                </div>
            </div>
        `;
    },

    renderLogin() {
        this.app.innerHTML = `
            <div class="auth-container fade-in">
                <div class="auth-header">
                    <h1 class="auth-title">Welcome Back</h1>
                    <p class="auth-subtitle">Sign in to manage your tournaments</p>
                </div>
                <div class="glass-card form-card">
                    <form id="login-form">
                        <div class="form-group">
                            <label class="form-label">Email Address</label>
                            <input type="email" id="email" class="form-control" placeholder="name@example.com" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Password</label>
                            <input type="password" id="password" class="form-control" placeholder="••••••••" required>
                        </div>
                        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:12px;">Sign In</button>
                    </form>
                    <div class="form-footer">
                        Don't have an account? <a href="/register" data-link>Create one</a>
                    </div>
                </div>
            </div>
        `;
    },

    renderRegister() {
        this.app.innerHTML = `
            <div class="auth-container fade-in">
                <div class="auth-header">
                    <h1 class="auth-title">Join the League</h1>
                    <p class="auth-subtitle">Create an account to start organizing</p>
                </div>
                <div class="glass-card form-card">
                    <form id="register-form">
                        <div class="form-group">
                            <label class="form-label">Full Name</label>
                            <input type="text" id="name" class="form-control" placeholder="John Doe" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Email Address</label>
                            <input type="email" id="email" class="form-control" placeholder="name@example.com" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Password</label>
                            <input type="password" id="password" class="form-control" placeholder="••••••••" required>
                        </div>
                        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:12px;">Create Account</button>
                    </form>
                    <div class="form-footer">
                        Already have an account? <a href="/login" data-link>Sign in</a>
                    </div>
                </div>
            </div>
        `;
    },

    renderTournamentCreate() {
        if (!AuthService.isAuthenticated()) {
            this.renderLogin();
            this.showNotification('Please login to create a tournament', 'error');
            return;
        }

        this.app.innerHTML = `
            <div class="fade-in" style="max-width:800px;margin: 0 auto;">
                <div style="margin-bottom:32px;">
                    <h1 style="font-size:2.5rem;margin-bottom:8px;">Host New Tournament</h1>
                    <p style="color:var(--text-secondary);">Set the details for your upcoming pingpong event</p>
                </div>

                <div class="glass-card form-card">
                    <form id="tournament-form">
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">
                            <div class="form-group" style="grid-column: span 2;">
                                <label class="form-label">Tournament Name</label>
                                <input type="text" id="name" class="form-control" placeholder="City Championship 2024" required>
                            </div>
                            
                            <div class="form-group" style="grid-column: span 2;">
                                <label class="form-label">Description</label>
                                <textarea id="description" class="form-control" rows="3" placeholder="Tell us about the tournament..."></textarea>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Venue / Location</label>
                                <input type="text" id="venue" class="form-control" placeholder="Community Center" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Start Date</label>
                                <input type="date" id="start_date" class="form-control" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Format</label>
                                <select id="format" class="form-control">
                                    <option value="single_elim">Single Elimination</option>
                                    <option value="round_robin">Round Robin</option>
                                    <option value="double_elim">Double Elimination (Coming Soon)</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Max Participants</label>
                                <input type="number" id="max_participants" class="form-control" value="16" min="2" max="128" required>
                            </div>
                        </div>

                        <div style="margin-top:32px;display:flex;gap:16px;">
                            <button type="submit" class="btn btn-primary" style="flex:1;">Create Tournament</button>
                            <a href="/" class="btn btn-secondary" style="flex:1;" data-link>Cancel</a>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }
};

export default UI;
