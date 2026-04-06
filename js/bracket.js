/**
 * Bracket Generation Logic for Pingpong Tournaments
 */

const BracketService = {
    /**
     * Generates a Single Elimination bracket for a list of participants
     * @param {Array} participants - List of approved participants (objects with id)
     * @returns {Array} List of Match objects for the full bracket
     */
    generateSingleElimination(participants) {
        const numParticipants = participants.length;
        if (numParticipants < 2) return [];

        // Determine the next power of 2 for the bracket size
        const bracketSize = Math.pow(2, Math.ceil(Math.log2(numParticipants)));
        const rounds = Math.log2(bracketSize);

        let matches = [];
        let previousRoundMatches = [];

        // 1. Create Round 1 Matches
        // The first round matches involve all participants
        // "Byes" occur if numParticipants < bracketSize
        const numFirstRoundMatches = bracketSize / 2;
        
        // Shuffle participants for random seeding (or can be based on seed field later)
        const shuffledParticipants = [...participants].sort(() => Math.random() - 0.5);

        for (let i = 0; i < numFirstRoundMatches; i++) {
            const p1 = shuffledParticipants[i * 2] || null;
            const p2 = shuffledParticipants[i * 2 + 1] || null;

            const match = {
                id: crypto.randomUUID(),
                round: 1,
                match_num: i + 1,
                player1_id: p1?.user_id || null, // null means "BYE"
                player2_id: p2?.user_id || null,
                winner_id: null,
                score: null,
                status: 'scheduled',
                next_match_id: null // To be filled in later
            };

            // If it's a BYE, automatically set winner
            if (p1 && !p2) {
                match.winner_id = p1.user_id;
                match.status = 'completed';
                match.score = 'BYE';
            } else if (!p1 && p2) {
                match.winner_id = p2.user_id;
                match.status = 'completed';
                match.score = 'BYE';
            } else if (p1 && p2) {
                match.status = 'scheduled';
            }

            matches.push(match);
            previousRoundMatches.push(match);
        }

        // 2. Create subsequent rounds
        let currentRound = 2;
        while (currentRound <= rounds) {
            const numRoundMatches = Math.pow(2, rounds - currentRound);
            const currentRoundMatches = [];

            for (let i = 0; i < numRoundMatches; i++) {
                const match = {
                    id: crypto.randomUUID(),
                    round: currentRound,
                    match_num: i + 1,
                    player1_id: null, // Will be filled by winners of previous round
                    player2_id: null,
                    winner_id: null,
                    score: null,
                    status: 'scheduled',
                    next_match_id: null
                };

                // Link previous round matches to this one
                const m1 = previousRoundMatches[i * 2];
                const m2 = previousRoundMatches[i * 2 + 1];
                
                m1.next_match_id = match.id;
                m2.next_match_id = match.id;

                // Handle progressions from Byes
                if (m1.winner_id) match.player1_id = m1.winner_id;
                if (m2.winner_id) match.player2_id = m2.winner_id;

                matches.push(match);
                currentRoundMatches.push(match);
            }

            previousRoundMatches = currentRoundMatches;
            currentRound++;
        }

        return matches;
    },

    /**
     * Generates a Round Robin bracket for a list of participants
     * @param {Array} participants - List of approved participants
     * @returns {Array} List of Match objects for the full league
     */
    generateRoundRobin(participants) {
        const numPlayers = participants.length;
        if (numPlayers < 2) return [];

        const players = [...participants].sort(() => Math.random() - 0.5);
        if (numPlayers % 2 !== 0) {
            players.push({ user_id: 'BYE' });
        }

        const n = players.length;
        const rounds = n - 1;
        const matchesPerRound = n / 2;
        let matches = [];

        // Round Robin Scheduling (Circle Method)
        for (let r = 0; r < rounds; r++) {
            for (let m = 0; m < matchesPerRound; m++) {
                const p1 = players[m];
                const p2 = players[n - 1 - m];

                // Skip matches with "BYE" player
                if (p1.user_id !== 'BYE' && p2.user_id !== 'BYE') {
                    matches.push({
                        id: crypto.randomUUID(),
                        round: r + 1,
                        match_num: m + 1,
                        player1_id: p1.user_id,
                        player2_id: p2.user_id,
                        winner_id: null,
                        score: null,
                        status: 'scheduled',
                        next_match_id: null // No next match in round robin
                    });
                }
            }
            // Rotate players (keep first fixed)
            players.splice(1, 0, players.pop());
        }

        return matches;
    },

    /**
     * Calculates standings for a tournament (League Table)
     * @param {Object} tournament - The tournament object
     * @returns {Array} List of participants with points, win/loss stats
     */
    calculateStandings(tournament) {
        const stats = tournament.participants.map(p => ({
            participant_id: p.id,
            user_id: p.user_id,
            played: 0,
            won: 0,
            lost: 0,
            points: 0,
            sets_won: 0,
            sets_lost: 0
        }));

        tournament.matches.forEach(m => {
            if (m.status !== 'completed') return;

            const p1 = stats.find(s => s.user_id === m.player1_id);
            const p2 = stats.find(s => s.user_id === m.player2_id);
            if (!p1 || !p2) return;

            p1.played++;
            p2.played++;

            // Score format "X-Y"
            const [s1, s2] = m.score.split('-').map(Number);
            p1.sets_won += s1;
            p1.sets_lost += s2;
            p2.sets_won += s2;
            p2.sets_lost += s1;

            if (m.winner_id === m.player1_id) {
                p1.won++;
                p1.points += 2;
                p2.lost++;
            } else {
                p2.won++;
                p2.points += 2;
                p1.lost++;
            }
        });

        // Rank by points, then sets difference
        return stats.sort((a, b) => (b.points - a.points) || ((b.sets_won - b.sets_lost) - (a.sets_won - a.sets_lost)));
    },

    /**
     * Advances a winner to the next match
     * @param {Array} matches - All matches in the tournament
     * @param {Object} currentMatch - The completed match
     * @param {String} winnerId - ID of the winning participant
     * @returns {Array} Updated matches list
     */
    /**
     * Advances a winner to the next match
     * @param {Array} matches - All matches in the tournament
     * @param {Object} currentMatch - The completed match
     * @param {String} winnerId - ID of the winning participant
     * @returns {Array} Updated matches list
     */
    advanceWinner(matches, currentMatch, winnerId) {
        if (!currentMatch.next_match_id) return matches; // Final match finished

        const nextMatch = matches.find(m => m.id === currentMatch.next_match_id);
        if (!nextMatch) return matches;

        // Is currentMatch match_num odd (player 1) or even (player 2) at next level?
        const isPlayer1Slot = currentMatch.match_num % 2 !== 0;

        if (isPlayer1Slot) {
            nextMatch.player1_id = winnerId;
        } else {
            nextMatch.player2_id = winnerId;
        }

        return matches;
    },

    /**
     * Generates a Hybrid (Groups then Knockout) structure
     * @param {Array} participants - List of approved participants
     * @param {Number} numGroups - Number of groups requested
     * @returns {Object} Object containing group matches and group mapping
     */
    generateHybrid(participants, numGroups) {
        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const groups = Array.from({ length: numGroups }, () => []);
        
        // Distribute participants into groups
        shuffled.forEach((p, idx) => {
            groups[idx % numGroups].push(p);
        });

        let allMatches = [];
        groups.forEach((groupParticipants, groupIdx) => {
            const groupName = String.fromCharCode(65 + groupIdx); // A, B, C, D...
            const groupMatches = this.generateRoundRobin(groupParticipants);
            
            // Tag matches with group name
            groupMatches.forEach(m => {
                m.group = groupName;
                m.id = `group-${groupName}-${m.id}`;
            });
            
            allMatches = allMatches.concat(groupMatches);
        });

        return {
            matches: allMatches,
            groups: groups.map((p, i) => ({ name: String.fromCharCode(65 + i), participants: p }))
        };
    },

    /**
     * Promotes top players from groups to a knockout bracket
     * @param {Object} tournament - Existing tournament with group results
     * @param {Number} advancingPerGroup - How many players advance from each group
     * @returns {Array} New knockout matches
     */
    promoteToKnockout(tournament, advancingPerGroup) {
        const winners = [];
        
        tournament.groups.forEach(group => {
            // Filter matches for this group
            const groupMatches = tournament.matches.filter(m => m.group === group.name);
            const groupResults = this.calculateStandings({ 
                participants: group.participants, 
                matches: groupMatches 
            });

            // Take the top X players
            const topPlayers = groupResults.slice(0, advancingPerGroup);
            winners.push(...topPlayers);
        });

        // Generate a new Single Elimination bracket for these winners
        const knockoutMatches = this.generateSingleElimination(winners.map(w => ({ user_id: w.user_id })));
        
        // Tag these as knockout matches
        knockoutMatches.forEach(m => {
            m.stage = 'knockout';
            m.round += 100; // Offset round count to separate from group rounds visually if needed
        });

        return knockoutMatches;
    }
};

export default BracketService;
