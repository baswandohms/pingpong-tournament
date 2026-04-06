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
    }
};

export default BracketService;
