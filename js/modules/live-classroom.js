/* Afaq external-course delivery compatibility layer.
   Live meetings/classrooms were retired. Course sessions are delivered externally. */
export function closeLiveClassroom() { return false; }
export async function checkLateTrainersForAdmin() { return []; }
export async function launchCourseLiveSession() {
  window.AfaqCore?.showToast?.("تم إيقاف قاعات ومحاضرات آفاق الداخلية. يتم تقديم الكورس خارج المنصة.");
  return null;
}
export async function openLiveClassroom() {
  window.AfaqCore?.showToast?.("لا توجد قاعات مباشرة داخل آفاق؛ يتم إرسال تفاصيل الكورس خارج المنصة.");
  return null;
}
window.AfaqLiveRoom = { closeLiveClassroom, checkLateTrainersForAdmin, launchCourseLiveSession, openLiveClassroom };
