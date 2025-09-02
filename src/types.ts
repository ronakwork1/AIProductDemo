export interface Player {
  id: string;
  name: string;
  gender: 'male' | 'female';
  role?: 'mens_doubles' | 'mixed_doubles'; // Only for male players
}

export interface Team {
  id: string;
  captainName: string;
  captainGender: 'male' | 'female';
  players: Player[];
  mensDoublesPairs?: { player1Id: string; player2Id: string }[];
  mixedDoublesPairs?: { maleId: string; femaleId: string }[];
}

export interface Match {
  id: string;
  type: 'mens_doubles' | 'mixed_doubles';
  team1Players: Player[];
  team2Players: Player[];
  team1Name: string; // Pairing name (e.g., "Michael & Vig")
  team2Name: string; // Pairing name (e.g., "John & Dave")
  team1Captain: string; // Team captain name for aggregation
  team2Captain: string; // Team captain name for aggregation
  result?: MatchResult;
}

export interface MatchResult {
  team1Score: number;
  team2Score: number;
  winner: 'team1' | 'team2';
}

export interface TeamScore {
  teamId: string;
  teamName: string;
  totalPoints: number;
  wins: number;
  losses: number;
}

export interface Tournament {
  id: string;
  name: string;
  teams: Team[];
  matches: Match[];
  status: 'setup' | 'scheduled' | 'in_progress' | 'completed';
}

export interface Court {
  id: string;
  number: number;
  isAvailable: boolean;
  currentMatch?: string; // matchId if in use
  nextScheduledMatch?: string; // matchId of next scheduled match
}

export interface CourtAvailability {
  totalCourts: number;
  availableCourts: number;
  courts: Court[];
  lastUpdated: Date;
}

export interface CourtAssignment {
  matchId: string;
  courtNumber: number;
  timeSlot: string;
}
