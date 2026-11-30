import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "@/lib/jobs/__tests__/fake-mongo";

const { getDbMock } = vi.hoisted(() => ({ getDbMock: vi.fn() }));
vi.mock("@/lib/mongodb", () => ({ getDb: getDbMock }));

const {
  createRecruiter,
  getRecruiterById,
  listRecruiters,
  updateRecruiter,
  deleteRecruiter,
} = await import("../db");

let fakeDb: Awaited<ReturnType<typeof createFakeDb>>;

beforeEach(async () => {
  fakeDb = await createFakeDb();
  getDbMock.mockResolvedValue(fakeDb);
});

const USER_1 = "user-1";
const USER_2 = "user-2";

describe("recruiter db operations (global / shared)", () => {
  it("creates and retrieves a recruiter freely accessible by anyone", async () => {
    const created = await createRecruiter(USER_1, {
      name: "Sarah Connors",
      company: "Cyberdyne",
      email: ["sarah@cyberdyne.com"],
      phone: [1234567890],
      notes: "Met at career fair",
    });

    expect(created.id).toBeDefined();
    expect(created.createdBy).toBe(USER_1);
    expect(created.name).toBe("Sarah Connors");
    expect(created.company).toBe("Cyberdyne");
    expect(created.email).toEqual(["sarah@cyberdyne.com"]);
    expect(created.phone).toEqual([1234567890]);
    expect(created.notes).toBe("Met at career fair");

    // Fetch by ID (freely accessible without userId restriction)
    const fetched = await getRecruiterById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe("Sarah Connors");
    expect(fetched?.createdBy).toBe(USER_1);
  });

  it("lists recruiters across all creators and filters by search query", async () => {
    // Created by User 1
    await createRecruiter(USER_1, {
      name: "Alice Recruiter",
      company: "Google",
      email: ["alice@google.com"],
      phone: [1111111111],
    });

    // Created by User 2
    await createRecruiter(USER_2, {
      name: "Bob Talent",
      company: "Apple",
      email: ["bob@apple.com"],
      phone: [2222222222],
    });

    // Both recruiters are visible in the shared pool
    const all = await listRecruiters();
    expect(all.count).toBe(2);
    expect(all.recruiters).toHaveLength(2);

    // Search by company
    const searchCompany = await listRecruiters({ q: "Apple" });
    expect(searchCompany.recruiters).toHaveLength(1);
    expect(searchCompany.recruiters[0].company).toBe("Apple");

    // Search by name
    const searchName = await listRecruiters({ q: "Alice" });
    expect(searchName.recruiters).toHaveLength(1);
    expect(searchName.recruiters[0].name).toBe("Alice Recruiter");
  });

  it("updates recruiter details", async () => {
    const created = await createRecruiter(USER_1, {
      name: "David Lee",
      company: "Amazon",
      email: ["david@amazon.com"],
      phone: [3333333333],
    });

    const updated = await updateRecruiter(created.id, {
      company: "AWS",
      phone: [4444444444, 5555555555],
    }, USER_2);

    expect(updated.company).toBe("AWS");
    expect(updated.phone).toEqual([4444444444, 5555555555]);
    expect(updated.email).toEqual(["david@amazon.com"]);
  });

  it("soft deletes a recruiter", async () => {
    const created = await createRecruiter(USER_1, {
      name: "Eve Adams",
      company: "Microsoft",
      email: ["eve@ms.com"],
      phone: [6666666666],
    });

    await deleteRecruiter(created.id, USER_2);

    // Should no longer appear in getRecruiterById or listRecruiters
    const fetched = await getRecruiterById(created.id);
    expect(fetched).toBeNull();

    const list = await listRecruiters();
    expect(list.count).toBe(0);
    expect(list.recruiters).toHaveLength(0);
  });
});
