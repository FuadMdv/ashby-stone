export const ROLES = ["owner", "yard", "sales"] as const;
export type Role = (typeof ROLES)[number];

export type Permission = "see-cost" | "manage-holds" | "manage-quotes" | "manage-slabs" | "confirm-cuts";

const ALLOWED: Record<Role, Permission[]> = {
  owner: ["see-cost", "manage-holds", "manage-quotes", "manage-slabs", "confirm-cuts"],
  yard: ["see-cost", "manage-slabs", "confirm-cuts"],
  sales: ["manage-holds", "manage-quotes"],
};

export const can = (role: Role, permission: Permission) => ALLOWED[role].includes(permission);

export const TITLES: Record<Role, string> = { owner: "Owner", yard: "Yard manager", sales: "Sales" };

/** The people of the sample yard, one for each role. */
export const PEOPLE: Record<Role, { name: string; title: string }> = {
  owner: { name: "Ellen Harwood", title: TITLES.owner },
  yard: { name: "Luis Ferrante", title: TITLES.yard },
  sales: { name: "Priya Lindqvist", title: TITLES.sales },
};
