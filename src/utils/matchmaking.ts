import { Team, Player, Match } from '../types';
import { v4 as uuidv4 } from 'uuid';

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getPlayersByGender(teams: Team[], gender: 'male' | 'female'): { player: Player; teamName: string }[] {
  const players: { player: Player; teamName: string }[] = [];
  
  teams.forEach(team => {
    team.players
      .filter(player => player.gender === gender)
      .forEach(player => {
        players.push({ player, teamName: team.captainName });
      });
  });
  
  return players;
}

export function createPairingMatches(team1: Team, team2: Team): Match[] {
  const matches: Match[] = [];
  
  // Get all saved pairings for both teams
  const team1MensPairs = team1.mensDoublesPairs || [];
  const team2MensPairs = team2.mensDoublesPairs || [];
  const team1MixedPairs = team1.mixedDoublesPairs || [];
  const team2MixedPairs = team2.mixedDoublesPairs || [];
  
  // 1. Men's Doubles Matches - Create matches between all men's doubles pairs
  team1MensPairs.forEach(team1Pair => {
    const team1Player1 = team1.players.find(p => p.id === team1Pair.player1Id);
    const team1Player2 = team1.players.find(p => p.id === team1Pair.player2Id);
    
    if (team1Player1 && team1Player2) {
      team2MensPairs.forEach(team2Pair => {
        const team2Player1 = team2.players.find(p => p.id === team2Pair.player1Id);
        const team2Player2 = team2.players.find(p => p.id === team2Pair.player2Id);
        
        if (team2Player1 && team2Player2) {
          matches.push({
            id: uuidv4(),
            type: 'mens_doubles',
            team1Players: [team1Player1, team1Player2],
            team2Players: [team2Player1, team2Player2],
            team1Name: `${team1Player1.name} & ${team1Player2.name}`,
            team2Name: `${team2Player1.name} & ${team2Player2.name}`,
            team1Captain: team1.captainName,
            team2Captain: team2.captainName
          });
        }
      });
    }
  });
  
  // 2. Mixed Doubles Matches - Create 1-to-1 pairing matches
  const maxMixedPairs = Math.min(team1MixedPairs.length, team2MixedPairs.length);
  
  for (let i = 0; i < maxMixedPairs; i++) {
    const team1Pair = team1MixedPairs[i];
    const team2Pair = team2MixedPairs[i];
    
    const team1Male = team1.players.find(p => p.id === team1Pair.maleId);
    const team1Female = team1.players.find(p => p.id === team1Pair.femaleId);
    const team2Male = team2.players.find(p => p.id === team2Pair.maleId);
    const team2Female = team2.players.find(p => p.id === team2Pair.femaleId);
    
    if (team1Male && team1Female && team2Male && team2Female) {
      matches.push({
        id: uuidv4(),
        type: 'mixed_doubles',
        team1Players: [team1Male, team1Female],
        team2Players: [team2Male, team2Female],
        team1Name: `${team1Male.name} & ${team1Female.name}`,
        team2Name: `${team2Male.name} & ${team2Female.name}`,
        team1Captain: team1.captainName,
        team2Captain: team2.captainName
      });
    }
  }
  
  return matches;
}

export function generateTournamentMatches(teams: Team[]): Match[] {
  const matches: Match[] = [];
  
  // Create matches for every team vs every other team using saved pairings
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      const pairingMatches = createPairingMatches(teams[i], teams[j]);
      matches.push(...pairingMatches);
    }
  }
  
  return matches;
}
