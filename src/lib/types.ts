export type GitHubData = {
  username: string;
  name: string;
  bio: string;
  company: string;
  url: string;
  repositories: {
    name: string;
    description: string;
    language: string | null;
    url: string;
  }[];
  languages: string[];
};

export type Profile = {
  id: string;
  name: string;
  headline: string;
  bio: string;
  interests: string[];
  networking_goals: string[];
  onboarded: boolean;
  created_at: string;
  github_data?: GitHubData | null;
};

export type Event = {
  id: string;
  title: string;
  description: string;
  location: string;
  starts_at: string;
  category: string;
  cover_style: string;
  duration_minutes: number;
  created_at: string;
};

export type Connection = {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};

export type Attendance = {
  event_id: string;
  profile_id: string;
  created_at: string;
};
export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type Table<Row, Insert = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, Pick<Profile, "id" | "name"> & Partial<Profile>>;
      events: Table<
        Event,
        Pick<Event, "title" | "description" | "location" | "starts_at"> &
          Partial<Event>
      >;
      event_attendees: Table<
        Attendance,
        Pick<Attendance, "event_id" | "profile_id"> & Partial<Attendance>
      >;
      connections: Table<
        Connection,
        Pick<Connection, "requester_id" | "recipient_id"> & Partial<Connection>
      >;
      messages: Table<
        Message,
        Pick<Message, "conversation_id" | "sender_id" | "content"> &
          Partial<Message>
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type DashboardData = {
  profile: Profile | null;
  userId: string | null;
  events: Event[];
  attendance: Attendance[];
  people: Profile[];
  connections: Connection[];
  error?: string;
};

export type ActionResult = { error?: string; success?: string };
