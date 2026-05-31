export type Group = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type Member = {
  id: string;
  group_id: string;
  name: string;
  created_at: string;
};

export type AvailabilitySlot = {
  id: string;
  member_id: string;
  date: string; // ISO date "YYYY-MM-DD"
  slot: number; // 0=00:00 … 47=23:30
};

export type MemberWithAvailability = Member & {
  availability: AvailabilitySlot[];
};

export type GroupWithMembers = Group & {
  members: MemberWithAvailability[];
};
