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
                                    <option value="round_robin">Round Robin (Coming Soon)</option>
                                </select>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Max Participants</label>
                                <input type="number" id="max_participants" class="form-control" value="8" min="2" max="128" required>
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
    },

    renderTournamentDetail(id, activeTab = 'info') {
        const t = StorageService.getTournamentById(id);
        const user = AuthService.getUser();
        const isOrganizer = user && t.organizer_id === user.id;
        const isParticipant = user && t.participants.some(p => p.user_id === user.id);
        const participant = t.participants.find(p => user && p.user_id === user.id);

        this.app.innerHTML = `
            <div class="fade-in">
                <div style="margin-bottom:32px;">
                    <a href="/" class="nav-link" style="display:inline-flex;align-items:center;gap:8px;margin-bottom:16px;" data-link>
                        <i data-lucide="arrow-left" style="width:18px;"></i> Back to Home
                    </a>
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">
                        <div>
                            <h1 style="font-size:3rem;line-height:1;">${t.name}</h1>
                            <div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
                                <span class="badge badge-${t.status}">${t.status.replace('_', ' ')}</span>
                                <span style="color:var(--text-secondary);font-size:0.9rem;">${t.participants.length} / ${t.max_participants} Participants</span>
                            </div>
                        </div>
                        <div class="header-actions">
                            ${!isOrganizer && !isParticipant && t.status === 'registration_open' ? `
                                <button id="join-btn" class="btn btn-primary">Join Tournament</button>
                            ` : ''}
                            ${isParticipant && participant.status === 'pending' ? `
                                <span class="badge badge-draft">Wait for approval</span>
                            ` : ''}
                            ${isOrganizer && t.status === 'registration_open' && t.participants.length >= 2 ? `
                                <button id="start-btn" class="btn btn-primary">Start Tournament</button>
                            ` : ''}
                        </div>
                    </div>
                </div>

                <!-- Tabs -->
                <div class="glass" style="display:flex;gap:32px;padding: 12px 32px;margin-bottom:32px;border-radius:var(--radius-full);">
                    <button class="nav-link tab-btn ${activeTab === 'info' ? 'active' : ''}" data-tab="info">Information</button>
                    <button class="nav-link tab-btn ${activeTab === 'participants' ? 'active' : ''}" data-tab="participants">Participants</button>
                    <button class="nav-link tab-btn ${activeTab === 'bracket' ? 'active' : ''}" data-tab="bracket">Bracket</button>
                </div>

                <div id="tab-content">
                    ${this.renderTabContent(t, activeTab, isOrganizer)}
                </div>
            </div>
            
            <div id="modal-root"></div>
        `;
        lucide.createIcons();
    },

    renderTabContent(t, tab, isOrganizer) {
        if (tab === 'info') {
            return `
                <div style="display:grid;grid-template-columns: 2fr 1fr; gap:32px;">
                    <div class="glass-card">
                        <h3 style="margin-bottom:16px;">Description</h3>
                        <p style="color:var(--text-secondary);white-space:pre-wrap;">${t.description || 'No description provided.'}</p>
                    </div>
                    <div class="glass-card">
                        <h3 style="margin-bottom:16px;">Details</h3>
                        <div style="display:flex;flex-direction:column;gap:16px;">
                            <div class="info-row"><i data-lucide="calendar"></i> <span>${new Date(t.start_date).toLocaleDateString()}</span></div>
                            <div class="info-row"><i data-lucide="map-pin"></i> <span>${t.venue}</span></div>
                            <div class="info-row"><i data-lucide="settings"></i> <span>Format: ${t.format.replace('_', ' ')}</span></div>
                        </div>
                    </div>
                </div>
            `;
        }

        if (tab === 'participants') {
            const approved = t.participants.filter(p => p.status !== 'rejected');
            return `
                <div class="glass-card">
                    <div class="section-header">
                        <h3>Participant List</h3>
                        <span>${approved.length} Registered</span>
                    </div>
                    <div style="margin-top:24px;">
                        ${approved.length > 0 ? `
                            <table style="width:100%;text-align:left;border-collapse:collapse;">
                                <thead style="color:var(--text-muted);font-size:0.85rem;border-bottom:1px solid var(--glass-border);">
                                    <tr>
                                        <th style="padding:12px;">Player</th>
                                        <th style="padding:12px;">Status</th>
                                        ${isOrganizer ? '<th style="padding:12px;text-align:right;">Actions</th>' : ''}
                                    </tr>
                                </thead>
                                <tbody>
                                    ${approved.map(p => {
                                        const user = StorageService.getUsers().find(u => u.id === p.user_id);
                                        return `
                                            <tr style="border-bottom:1px solid var(--glass-border);">
                                                <td style="padding:16px;display:flex;align-items:center;gap:12px;">
                                                    <img src="${user.avatar_url}" style="width:32px;height:32px;border-radius:50%;">
                                                    <span>${user.name}</span>
                                                </td>
                                                <td style="padding:16px;">
                                                    <span class="badge badge-${p.status}">${p.status}</span>
                                                </td>
                                                ${isOrganizer ? `
                                                    <td style="padding:16px;text-align:right;">
                                                        ${p.status === 'pending' ? `
                                                            <button class="btn btn-primary approve-btn" data-id="${p.id}" style="padding:4px 12px;font-size:0.75rem;">Approve</button>
                                                            <button class="btn btn-secondary reject-btn" data-id="${p.id}" style="padding:4px 12px;font-size:0.75rem;">Reject</button>
                                                        ` : ''}
                                                    </td>
                                                ` : ''}
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        ` : '<p style="text-align:center;padding:40px;color:var(--text-muted);">No participants yet.</p>'}
                    </div>
                </div>
            `;
        }

        if (tab === 'bracket') {
            if (t.status === 'registration_open') {
                return `
                    <div class="glass-card" style="text-align:center;padding:60px;">
                        <i data-lucide="layout" style="width:48px;height:48px;color:var(--text-muted);margin-bottom:16px;"></i>
                        <p style="color:var(--text-secondary);">The bracket will be generated once the tournament starts.</p>
                    </div>
                `;
            }

            return `
                <div class="bracket-container" style="overflow-x:auto;padding-bottom:40px;">
                    <div class="bracket-tree" style="display:flex;gap:40px;min-width:max-content;">
                        ${this.renderBracketRounds(t, isOrganizer)}
                    </div>
                </div>
            `;
        }
    },

    renderBracketRounds(t, isOrganizer) {
        const rounds = Math.max(...t.matches.map(m => m.round));
        let html = '';

        for (let r = 1; r <= rounds; r++) {
            const roundMatches = t.matches.filter(m => m.round === r).sort((a,b) => a.match_num - b.match_num);
            html += `
                <div class="round-column" style="display:flex;flex-direction:column;justify-content:space-around;gap:20px;">
                    <div style="text-align:center;margin-bottom:20px;color:var(--text-muted);font-weight:700;text-transform:uppercase;font-size:0.75rem;">Round ${r}</div>
                    ${roundMatches.map(m => this.createMatchElement(m, t, isOrganizer)).join('')}
                </div>
            `;
        }
        return html;
    },

    createMatchElement(m, t, isOrganizer) {
        const p1 = m.player1_id ? StorageService.getUsers().find(u => u.id === m.player1_id) : null;
        const p2 = m.player2_id ? StorageService.getUsers().find(u => u.id === m.player2_id) : null;
        
        return `
            <div class="match-box glass-card ${isOrganizer && m.status !== 'completed' ? 'clickable' : ''}" 
                 data-match-id="${m.id}"
                 style="width:220px;padding:12px;margin:10px 0;border-left:4px solid ${m.status === 'completed' ? 'var(--success)' : 'var(--accent-primary)'};cursor:${isOrganizer && m.status !== 'completed' ? 'pointer' : 'default'}">
                <div style="display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;opacity:${m.player1_id ? 1 : 0.5}">
                        <div style="display:flex;align-items:center;gap:8px;overflow:hidden;">
                            ${p1 ? `<img src="${p1.avatar_url}" style="width:18px;height:18px;border-radius:50%;">` : '<i data-lucide="user" style="width:16px;"></i>'}
                            <span style="font-size:0.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p1 ? p1.name : (m.player2_id ? 'BYE' : 'TBD')}</span>
                        </div>
                        ${m.winner_id && m.winner_id === m.player1_id ? '<i data-lucide="check-circle" style="width:14px;color:var(--success);"></i>' : ''}
                    </div>
                    <div style="height:1px;background:var(--glass-border);"></div>
                    <div style="display:flex;justify-content:space-between;align-items:center;opacity:${m.player2_id ? 1 : 0.5}">
                        <div style="display:flex;align-items:center;gap:8px;overflow:hidden;">
                            ${p2 ? `<img src="${p2.avatar_url}" style="width:18px;height:18px;border-radius:50%;">` : '<i data-lucide="user" style="width:16px;"></i>'}
                            <span style="font-size:0.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p2 ? p2.name : (m.player1_id ? 'BYE' : 'TBD')}</span>
                        </div>
                        ${m.winner_id && m.winner_id === m.player2_id ? '<i data-lucide="check-circle" style="width:14px;color:var(--success);"></i>' : ''}
                    </div>
                </div>
                ${m.status === 'completed' ? `
                    <div style="margin-top:8px;text-align:center;font-weight:700;color:var(--accent-primary);font-size:0.75rem;">${m.score}</div>
                ` : ''}
            </div>
        `;
    },

    renderMatchScoreModal(m, t) {
        const p1 = StorageService.getUsers().find(u => u.id === m.player1_id);
        const p2 = StorageService.getUsers().find(u => u.id === m.player2_id);
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);backdrop-filter:blur(5px);z-index:3000;display:flex;justify-content:center;align-items:center;";
        modal.innerHTML = `
            <div class="glass-card fade-in" style="width:400px;padding:32px;">
                <h3 style="margin-bottom:24px;text-align:center;">Enter Match Score</h3>
                <form id="score-form">
                    <div style="display:grid;grid-template-columns: 1fr auto 1fr; gap:16px; align-items:center;margin-bottom:24px;">
                        <div style="text-align:center;">
                            <img src="${p1.avatar_url}" style="width:48px;height:48px;border-radius:50%;margin-bottom:8px;">
                            <p style="font-size:0.9rem;">${p1.name}</p>
                            <input type="number" id="p1_score" class="form-control" style="text-align:center;margin-top:12px;font-size:1.5rem;" value="0" min="0" required>
                        </div>
                        <div style="font-size:1.5rem;font-weight:800;color:var(--text-muted);">VS</div>
                        <div style="text-align:center;">
                            <img src="${p2.avatar_url}" style="width:48px;height:48px;border-radius:50%;margin-bottom:8px;">
                            <p style="font-size:0.9rem;">${p2.name}</p>
                            <input type="number" id="p2_score" class="form-control" style="text-align:center;margin-top:12px;font-size:1.5rem;" value="0" min="0" required>
                        </div>
                    </div>
                    <div style="display:flex;gap:12px;">
                        <button type="submit" class="btn btn-primary" style="flex:1;">Submit Result</button>
                        <button type="button" class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
    }
};

export default UI;
