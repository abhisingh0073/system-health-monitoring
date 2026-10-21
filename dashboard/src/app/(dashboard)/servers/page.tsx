// import { getAllServers } from "@/services/server.service";
// import { ServerTable } from "@/components/ServerTable";
// import type { Server } from "@/types/server";
// import { ServerInventory } from "@/components/ServerInventory";

// async function getServers(): Promise<Server[]> {
//   try {
//     const response = await getAllServers();
//     return response.data
//   } catch {
//     return [];
//   }
// }

// export default async function ServersPage() {
//   const servers = await getServers();

//   return (
//     <div className="space-y-6">
//       <div className="flex items-center justify-between">
//         <div>
//           <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Servers</h1>
//           <p className="text-sm text-[var(--text-secondary)] mt-1">
//             {servers.length} registered server{servers.length !== 1 ? "s" : ""}
//           </p>
//         </div>
//       </div>

//       {/* <ServerTable servers={servers} /> */}
//       <ServerInventory/>
//     </div>
//   );
// }




import { getAllServers } from "@/services/server.service";
import { ServerInventory } from "@/components/ServerInventory";
import type { Server } from "@/types/server";
import type { PaginationMeta, PaginatedResponse } from "@/types/api";

const emptyPagination: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

async function getServers(): Promise<PaginatedResponse<Server[]>> {
  try {
    return await getAllServers();
  } catch {
    return {
      success: false,
      data: [],
      pagination: emptyPagination,
    };
  }
}

export default async function ServersPage() {
  const result = await getServers();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Servers
          </h1>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {result.pagination.total} registered server
            {result.pagination.total !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <ServerInventory
        initialServers={result.data}
        initialPagination={result.pagination}
      />
    </div>
  );
}