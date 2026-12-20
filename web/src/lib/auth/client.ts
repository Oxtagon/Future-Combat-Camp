export async function logoutAdmin(): Promise<void> {
  try {
    await fetch("/api/auth/admin/logout", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    // Navigator tetap mengarahkan ke halaman login meski permintaan gagal.
  }
}
