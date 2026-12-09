// ============================================================================
// AFAQ | آفاق - نظام حجز الكورسات برقم الواتساب الإجباري (courses-system.js)
// تم إلغاء البث المباشر والشات الجماعي بالكامل
// ============================================================================
import { db, auth } from './afaq-ux.js';
import {
  collection, addDoc, doc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// فتح نافذة التقديم والدفع للكورس
window.openCourseEnrollModal = function(courseId, courseTitle) {
  document.getElementById('enrollCourseId').value = courseId;
  document.getElementById('enrollCourseTitle').textContent = `التسجيل في: ${courseTitle}`;
  if (auth.currentUser && auth.currentUser.displayName) {
    document.getElementById('enrollFullName').value = auth.currentUser.displayName;
  }
  window.openModal('courseEnrollModal');
};

// ضغط صورة إيصال الدفع تلقائياً لتسريع الرفع على الموبايل وتوفير المساحة
function compressReceiptImage(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}

// إرسال طلب الانضمام للكورس مع التحقق الإجباري من رقم الواتساب
window.submitCourseEnrollment = async function(e) {
  e.preventDefault();
  const btn = document.getElementById('btnSubmitEnroll');
  const courseId = document.getElementById('enrollCourseId').value;
  const courseTitle = document.getElementById('enrollCourseTitle').textContent.replace('التسجيل في: ', '');
  const fullName = document.getElementById('enrollFullName').value.trim();
  const whatsapp = document.getElementById('enrollWhatsapp').value.trim();
  const fileInput = document.getElementById('enrollReceiptFile');

  // التحقق الصارم من رقم الواتساب الإجباري
  const digitsOnly = whatsapp.replace(/[^0-9]/g, '');
  if (digitsOnly.length < 10) {
    alert("⚠️ يرجى إدخال رقم واتساب صحيح مع كود الدولة (10 أرقام على الأقل) لنتمكن من إضافتك لجروب الكورس.");
    return;
  }

  if (!fileInput.files || !fileInput.files[0]) {
    alert("⚠️ يرجى إرفاق صورة إيصال الدفع.");
    return;
  }

  btn.disabled = true;
  btn.textContent = "جاري ضغط الإيصال وإرسال الطلب...";

  try {
    const compressedReceiptBase64 = await compressReceiptImage(fileInput.files[0]);

    await addDoc(collection(db, "courseEnrollments"), {
      courseId,
      courseTitle,
      userId: auth.currentUser ? auth.currentUser.uid : null,
      fullName,
      whatsapp,
      receiptUrl: compressedReceiptBase64,
      status: 'pending',
      createdAt: serverTimestamp()
    });

    // حفظ رقم الواتساب في بروفايل المستخدم أيضاً إذا كان مسجلاً
    if (auth.currentUser) {
      await updateDoc(doc(db, "users", auth.currentUser.uid), {
        whatsapp,
        fullName
      }).catch(() => {});
    }

    alert("✅ تم استلام طلبك وإيصال الدفع بنجاح!\nسيقوم فريق منصة آفاق بمراجعة الإيصال وإضافتك مباشرة إلى جروب الواتساب الخاص بالكورس.");
    document.getElementById('courseEnrollForm').reset();
    window.closeModal('courseEnrollModal');
  } catch (err) {
    alert("حدث خطأ أثناء إرسال الطلب: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "إرسال طلب الانضمام وتأكيد الدفع";
  }
};
