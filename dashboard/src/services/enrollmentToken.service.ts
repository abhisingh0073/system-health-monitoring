import { api } from "@/lib/api";


export interface EntrollementTokenResponse{
  success: boolean;
  message: string;
  data: {
    token: string;
    enrollmentId: string;
  }
  installCommand: string;
}

interface EnrollmentInput{
  name: string | null;
  groupId: string | null;
}

export async function generateEnrollmentToken(data: EnrollmentInput) {
  return api.post<EntrollementTokenResponse>("/enrollment", {data});
}
