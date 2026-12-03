"use client";

import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/api-url";

type Member = {
  id: string;
  role: string;
  status: string;
  user: { fullName: string; email: string };
};
type MembersResponse = Member[] | { message?: string | string[] };

function errorText(message: string | string[] | undefined) {
  if (Array.isArray(message)) return message.join(" ");
  return message ?? "Unable to load members.";
}

export default function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadMembers() {
      try {
        const response = await fetch(`${apiUrl}/members`, {
          credentials: "include",
          signal: controller.signal,
        });
        const result = (await response.json()) as MembersResponse;
        if (!response.ok || !Array.isArray(result)) {
          throw new Error(errorText((result as { message?: string | string[] }).message));
        }
        setMembers(result);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Unable to load members.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadMembers();
    return () => controller.abort();
  }, []);

  return (
    <div className="p-5 lg:p-8">
      <div>
        <p className="text-sm text-[#818e86]">People in this workspace</p>
        <h1 className="mt-1 text-3xl font-bold">Members</h1>
      </div>
      <div className="mt-8 overflow-hidden rounded-2xl border border-[#e5ebe7] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#8b978f]">
              <tr>
                <th className="px-5 py-4">Member</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-t border-[#edf1ee]">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-[#edf7f2] font-bold text-[#16865a]">
                        {member.user.fullName[0]?.toUpperCase() ?? "M"}
                      </span>
                      <div>
                        <p className="font-bold">{member.user.fullName}</p>
                        <p className="mt-1 text-xs text-[#929b96]">{member.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">{member.role.toLowerCase()}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-[#eaf7ef] px-2.5 py-1 text-xs font-bold text-[#16865a]">
                      {member.status.toLowerCase()}
                    </span>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr className="border-t border-[#edf1ee]">
                  <td colSpan={3} className="px-5 py-8 text-center text-[#818e86]">
                    Loading members...
                  </td>
                </tr>
              )}
              {!loading && !error && members.length === 0 && (
                <tr className="border-t border-[#edf1ee]">
                  <td colSpan={3} className="px-5 py-8 text-center text-[#818e86]">
                    No members found.
                  </td>
                </tr>
              )}
              {error && (
                <tr className="border-t border-[#edf1ee]">
                  <td colSpan={3} role="alert" className="px-5 py-8 text-center text-red-700">
                    {error}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
