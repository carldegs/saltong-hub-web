export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      achievement_rules: {
        Row: {
          achievement_key: string;
          metric: string;
          scope_key: string;
          threshold: number;
        };
        Insert: {
          achievement_key: string;
          metric: string;
          scope_key: string;
          threshold: number;
        };
        Update: {
          achievement_key?: string;
          metric?: string;
          scope_key?: string;
          threshold?: number;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          groupId: string;
          joinedAt: string;
          role: string;
          userId: string;
        };
        Insert: {
          groupId: string;
          joinedAt?: string;
          role?: string;
          userId: string;
        };
        Update: {
          groupId?: string;
          joinedAt?: string;
          role?: string;
          userId?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_groupId_fkey";
            columns: ["groupId"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_userid_fkey";
            columns: ["userId"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          avatarUrl: string | null;
          createdAt: string;
          createdBy: string | null;
          hideUnsolvedMembers: boolean;
          id: string;
          inviteCode: string;
          invitesEnabled: boolean | null;
          isPublic: boolean | null;
          memberCount: number | null;
          name: string;
          updatedAt: string;
        };
        Insert: {
          avatarUrl?: string | null;
          createdAt?: string;
          createdBy?: string | null;
          hideUnsolvedMembers?: boolean;
          id?: string;
          inviteCode: string;
          invitesEnabled?: boolean | null;
          isPublic?: boolean | null;
          memberCount?: number | null;
          name: string;
          updatedAt?: string;
        };
        Update: {
          avatarUrl?: string | null;
          createdAt?: string;
          createdBy?: string | null;
          hideUnsolvedMembers?: boolean;
          id?: string;
          inviteCode?: string;
          invitesEnabled?: boolean | null;
          isPublic?: boolean | null;
          memberCount?: number | null;
          name?: string;
          updatedAt?: string;
        };
        Relationships: [];
      };
      "mathinik-user-rounds": {
        Row: {
          completedAt: string | null;
          date: string;
          equations: string | null;
          operationCount: number | null;
          roundId: number;
          solvedLive: boolean;
          startedAt: string;
          updatedAt: string;
          userId: string;
        };
        Insert: {
          completedAt?: string | null;
          date: string;
          equations?: string | null;
          operationCount?: number | null;
          roundId: number;
          solvedLive?: boolean;
          startedAt?: string;
          updatedAt?: string;
          userId: string;
        };
        Update: {
          completedAt?: string | null;
          date?: string;
          equations?: string | null;
          operationCount?: number | null;
          roundId?: number;
          solvedLive?: boolean;
          startedAt?: string;
          updatedAt?: string;
          userId?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          updated_at: string;
          username: string;
          visibility: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          updated_at?: string;
          username: string;
          visibility?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
          username?: string;
          visibility?: string;
        };
        Relationships: [];
      };
      "saltong-hex-rounds": {
        Row: {
          centerLetter: string | null;
          createdAt: string | null;
          date: string;
          maxScore: number | null;
          numPangrams: number | null;
          numWords: number | null;
          rootWord: string | null;
          roundId: number;
          wordId: number | null;
          words: string | null;
        };
        Insert: {
          centerLetter?: string | null;
          createdAt?: string | null;
          date: string;
          maxScore?: number | null;
          numPangrams?: number | null;
          numWords?: number | null;
          rootWord?: string | null;
          roundId: number;
          wordId?: number | null;
          words?: string | null;
        };
        Update: {
          centerLetter?: string | null;
          createdAt?: string | null;
          date?: string;
          maxScore?: number | null;
          numPangrams?: number | null;
          numWords?: number | null;
          rootWord?: string | null;
          roundId?: number;
          wordId?: number | null;
          words?: string | null;
        };
        Relationships: [];
      };
      "saltong-hex-user-rounds": {
        Row: {
          bathalaLiveAt: string | null;
          date: string;
          guessedWords: string | null;
          isRevealed: boolean | null;
          isTopRank: boolean | null;
          isTopRankWhileLive: boolean | null;
          livePangramTimes: string[] | null;
          liveScore: number | null;
          magalingAt: string | null;
          magalingLiveAt: string | null;
          startedAt: string | null;
          updatedAt: string | null;
          userId: string;
          vaultScore: number | null;
        };
        Insert: {
          bathalaLiveAt?: string | null;
          date: string;
          guessedWords?: string | null;
          isRevealed?: boolean | null;
          isTopRank?: boolean | null;
          isTopRankWhileLive?: boolean | null;
          livePangramTimes?: string[] | null;
          liveScore?: number | null;
          magalingAt?: string | null;
          magalingLiveAt?: string | null;
          startedAt?: string | null;
          updatedAt?: string | null;
          userId: string;
          vaultScore?: number | null;
        };
        Update: {
          bathalaLiveAt?: string | null;
          date?: string;
          guessedWords?: string | null;
          isRevealed?: boolean | null;
          isTopRank?: boolean | null;
          isTopRankWhileLive?: boolean | null;
          livePangramTimes?: string[] | null;
          liveScore?: number | null;
          magalingAt?: string | null;
          magalingLiveAt?: string | null;
          startedAt?: string | null;
          updatedAt?: string | null;
          userId?: string;
          vaultScore?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "saltong-hex-user-rounds_date_fkey";
            columns: ["date"];
            isOneToOne: false;
            referencedRelation: "saltong-hex-rounds";
            referencedColumns: ["date"];
          },
        ];
      };
      "saltong-main-rounds": {
        Row: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Insert: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Update: {
          createdAt?: string;
          date?: string;
          gameId?: number;
          word?: string;
        };
        Relationships: [];
      };
      "saltong-max-rounds": {
        Row: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Insert: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Update: {
          createdAt?: string;
          date?: string;
          gameId?: number;
          word?: string;
        };
        Relationships: [];
      };
      "saltong-mini-rounds": {
        Row: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Insert: {
          createdAt: string;
          date: string;
          gameId: number;
          word: string;
        };
        Update: {
          createdAt?: string;
          date?: string;
          gameId?: number;
          word?: string;
        };
        Relationships: [];
      };
      "saltong-rounds": {
        Row: {
          createdAt: string | null;
          date: string;
          mode: string;
          roundId: number;
          word: string;
        };
        Insert: {
          createdAt?: string | null;
          date: string;
          mode: string;
          roundId: number;
          word: string;
        };
        Update: {
          createdAt?: string | null;
          date?: string;
          mode?: string;
          roundId?: number;
          word?: string;
        };
        Relationships: [];
      };
      "saltong-user-rounds": {
        Row: {
          answer: string;
          date: string;
          endedAt: string | null;
          grid: string | null;
          isCorrect: boolean | null;
          mode: string;
          solvedLive: boolean | null;
          solvedTurn: number | null;
          startedAt: string;
          updatedAt: string | null;
          userId: string;
        };
        Insert: {
          answer: string;
          date: string;
          endedAt?: string | null;
          grid?: string | null;
          isCorrect?: boolean | null;
          mode: string;
          solvedLive?: boolean | null;
          solvedTurn?: number | null;
          startedAt: string;
          updatedAt?: string | null;
          userId: string;
        };
        Update: {
          answer?: string;
          date?: string;
          endedAt?: string | null;
          grid?: string | null;
          isCorrect?: boolean | null;
          mode?: string;
          solvedLive?: boolean | null;
          solvedTurn?: number | null;
          startedAt?: string;
          updatedAt?: string | null;
          userId?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saltong-user-rounds_date_mode_fkey";
            columns: ["date", "mode"];
            isOneToOne: false;
            referencedRelation: "saltong-rounds";
            referencedColumns: ["date", "mode"];
          },
        ];
      };
      "saltong-user-stats": {
        Row: {
          createdAt: string;
          currentWinStreak: number | null;
          lastGameDate: string | null;
          lastRoundId: number | null;
          longestWinStreak: number | null;
          mode: string;
          totalLosses: number | null;
          totalWins: number | null;
          updatedAt: string;
          userId: string;
          winTurns: Json[] | null;
        };
        Insert: {
          createdAt?: string;
          currentWinStreak?: number | null;
          lastGameDate?: string | null;
          lastRoundId?: number | null;
          longestWinStreak?: number | null;
          mode: string;
          totalLosses?: number | null;
          totalWins?: number | null;
          updatedAt?: string;
          userId: string;
          winTurns?: Json[] | null;
        };
        Update: {
          createdAt?: string;
          currentWinStreak?: number | null;
          lastGameDate?: string | null;
          lastRoundId?: number | null;
          longestWinStreak?: number | null;
          mode?: string;
          totalLosses?: number | null;
          totalWins?: number | null;
          updatedAt?: string;
          userId?: string;
          winTurns?: Json[] | null;
        };
        Relationships: [];
      };
      "sudoku-user-rounds": {
        Row: {
          cells: string;
          completedAt: string | null;
          date: string;
          firstHintAt: string | null;
          hintCount: number;
          hintTrackingAt: string | null;
          mistakeCount: number;
          mode: string;
          moveCount: number;
          roundId: number;
          solvedLive: boolean;
          startedAt: string;
          updatedAt: string;
          userId: string;
        };
        Insert: {
          cells?: string;
          completedAt?: string | null;
          date: string;
          firstHintAt?: string | null;
          hintCount?: number;
          hintTrackingAt?: string | null;
          mistakeCount?: number;
          mode: string;
          moveCount?: number;
          roundId: number;
          solvedLive?: boolean;
          startedAt?: string;
          updatedAt?: string;
          userId: string;
        };
        Update: {
          cells?: string;
          completedAt?: string | null;
          date?: string;
          firstHintAt?: string | null;
          hintCount?: number;
          hintTrackingAt?: string | null;
          mistakeCount?: number;
          mode?: string;
          moveCount?: number;
          roundId?: number;
          solvedLive?: boolean;
          startedAt?: string;
          updatedAt?: string;
          userId?: string;
        };
        Relationships: [];
      };
      user_achievements: {
        Row: {
          achievement_key: string;
          earned_at: string | null;
          mode: string | null;
          puzzle_date: string | null;
          recorded_at: string;
          save_ref: string | null;
          scope_key: string;
          user_id: string;
        };
        Insert: {
          achievement_key: string;
          earned_at?: string | null;
          mode?: string | null;
          puzzle_date?: string | null;
          recorded_at?: string;
          save_ref?: string | null;
          scope_key: string;
          user_id: string;
        };
        Update: {
          achievement_key?: string;
          earned_at?: string | null;
          mode?: string | null;
          puzzle_date?: string | null;
          recorded_at?: string;
          save_ref?: string | null;
          scope_key?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_achievements_scope_key_achievement_key_fkey";
            columns: ["scope_key", "achievement_key"];
            isOneToOne: false;
            referencedRelation: "achievement_rules";
            referencedColumns: ["scope_key", "achievement_key"];
          },
        ];
      };
      "user-game-stats": {
        Row: {
          bests: Json;
          createdAt: string;
          currentCompletionStreak: number;
          gameId: string;
          lastCompletedDate: string | null;
          lastCompletedRoundId: number | null;
          lastPlayedDate: string | null;
          longestCompletionStreak: number;
          mode: string;
          totalCompleted: number;
          totals: Json;
          totalStarted: number;
          updatedAt: string;
          userId: string;
        };
        Insert: {
          bests?: Json;
          createdAt?: string;
          currentCompletionStreak?: number;
          gameId: string;
          lastCompletedDate?: string | null;
          lastCompletedRoundId?: number | null;
          lastPlayedDate?: string | null;
          longestCompletionStreak?: number;
          mode?: string;
          totalCompleted?: number;
          totals?: Json;
          totalStarted?: number;
          updatedAt?: string;
          userId: string;
        };
        Update: {
          bests?: Json;
          createdAt?: string;
          currentCompletionStreak?: number;
          gameId?: string;
          lastCompletedDate?: string | null;
          lastCompletedRoundId?: number | null;
          lastPlayedDate?: string | null;
          longestCompletionStreak?: number;
          mode?: string;
          totalCompleted?: number;
          totals?: Json;
          totalStarted?: number;
          updatedAt?: string;
          userId?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_view_group_results: { Args: { p_group: string }; Returns: boolean };
      get_achievements: { Args: { p_user: string }; Returns: Json };
      get_group_members_hex_rounds: {
        Args: { p_date: string; p_group: string };
        Returns: {
          avatarUrl: string;
          displayName: string;
          isTopRank: boolean;
          liveScore: number;
          role: string;
          startedAt: string;
          userId: string;
          username: string;
          vaultScore: number;
        }[];
      };
      get_group_members_rounds: {
        Args: { p_date: string; p_group: string; p_mode: string };
        Returns: {
          avatarUrl: string;
          displayName: string;
          endedAt: string;
          role: string;
          solvedTurn: number;
          startedAt: string;
          userId: string;
          username: string;
        }[];
      };
      is_group_admin: {
        Args: { p_group: string; p_user: string };
        Returns: boolean;
      };
      is_group_member: {
        Args: { p_group: string; p_user: string };
        Returns: boolean;
      };
      record_sudoku_hint: {
        Args: {
          p_date: string;
          p_mode: string;
          p_round_id: number;
          p_user: string;
        };
        Returns: Json;
      };
      save_hex_round: {
        Args: {
          p_date: string;
          p_reveal: boolean;
          p_save_ref: string;
          p_user: string;
          p_word: string;
        };
        Returns: Json;
      };
      save_mathinik_round: {
        Args: {
          p_date: string;
          p_equations: string;
          p_operation_count: number;
          p_round_id: number;
          p_save_ref: string;
          p_started_at: string;
          p_user: string;
        };
        Returns: Json;
      };
      save_saltong_round: {
        Args: {
          p_date: string;
          p_grid: string;
          p_mode: string;
          p_save_ref: string;
          p_user: string;
        };
        Returns: Json;
      };
      save_sudoku_round: {
        Args: {
          p_date: string;
          p_grid: string;
          p_hint_count: number;
          p_mistake_count: number;
          p_mode: string;
          p_move_count: number;
          p_round_id: number;
          p_save_ref: string;
          p_started_at: string;
          p_user: string;
        };
        Returns: Json;
      };
      start_sudoku_round: {
        Args: {
          p_date: string;
          p_mode: string;
          p_round_id: number;
          p_user: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
