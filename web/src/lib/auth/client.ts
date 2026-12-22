async function postLogout(path: string): Promise<void> {
  try {
    await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    // Navigator tetap mengarahkan ke halaman login meski permintaan gagal.
  }
}

export async function logoutAdmin(): Promise<void> {
  await postLogout("/api/auth/admin/logout");
}

export async function logoutMember(): Promise<void> {
  await postLogout("/api/auth/member/logout");
}
