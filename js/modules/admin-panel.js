// ============================================================================
// AFAQ | آفاق - لوحة الإدارة الشاملة والتحكم الكامل (admin-panel.js)
// ============================================================================
import { db, auth } from './afaq-ux.js';
import {
  collection, doc, getDocs, getDoc, updateDoc, deleteDoc, addDoc,
  query, orderBy, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let currentAdminTab = 'overview';
let cachedUsers = [];
let cachedPosts = [];
let cachedCourses = [];
let cachedEnrollments = [];

// التحقق من صلاحية المدير من قاعدة البيانات
export async function checkAdminAccess(user) {
  if (!user) return false;
  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    const isAdmin = userSnap.exists() && userSnap.data().role === 'admin';
    const btnAdmin = document.getElementById('btnAdminPanel');
    const mobileAdmin = document.getElementById('mobileAdminTab');
    if (btnAdmin) btnAdmin.style.display = isAdmin ? 'inline-flex' : 'none';
    if (mobileAdmin) mobileAdmin.style.display = isAdmin ? 'flex' : 'none';
    return isAdmin;
  } catch (err) {
    console.error("Admin check error:", err);
    return false;
  }
}

// التبديل بين تبويبات لوحة الإدارة
window.renderAdminTab = async function(tabName, btnEl = null) {
  currentAdminTab = tabName;
  if (btnEl) {
    document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }

  const workspace = document.getElementById('adminWorkspace');
  workspace.innerHTML = `<div style="text-align:center; padding:3rem; color:#94a3b8;">جاري تحميل البيانات...</div>`;

  await refreshAllAdminData();

  if (tabName === 'overview') renderOverviewTab(workspace);
  else if (tabName === 'posts') renderPostsTab(workspace);
  else if (tabName === 'users') renderUsersTab(workspace);
  else if (tabName === 'courses') renderCoursesTab(workspace);
  else if (tabName === 'certificates') renderCertificatesTab(workspace);
};

// جلب كافة البيانات من Firestore
async function refreshAllAdminData() {
  const [usersSnap, postsSnap, coursesSnap, enrollSnap] = await Promise.all([
    getDocs(collection(db, "users")),
    getDocs(query(collection(db, "posts"), orderBy("createdAt", "desc"))),
    getDocs(collection(db, "courses")),
    getDocs(query(collection(db, "courseEnrollments"), orderBy("createdAt", "desc")))
  ]);

  cachedUsers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  cachedPosts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  cachedCourses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  cachedEnrollments = enrollSnap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// 1. تبويب النظرة العامة والإحصائيات
function renderOverviewTab(container) {
  const availablePosts = cachedPosts.filter(p => p.status !== 'completed').length;
  const completedPosts = cachedPosts.filter(p => p.status === 'completed').length;
  const pendingEnrollments = cachedEnrollments.filter(e => e.status === 'pending').length;

  container.innerHTML = `
    <h2 style="font-weight:900; margin-bottom:1.5rem;">📊 لوحة القيادة والملخص العام</h2>
    <div class="stats-grid">
      <div class="stat-card">
        <h4>إجمالي المستخدمين المسجلين</h4>
        <div class="num">${cachedUsers.length}</div>
      </div>
      <div class="stat-card">
        <h4>منشورات متاحة حالياً</h4>
        <div class="num" style="color:#10b981;">${availablePosts}</div>
      </div>
      <div class="stat-card">
        <h4>منشورات مكتملة العدد</h4>
        <div class="num" style="color:#f59e0b;">${completedPosts}</div>
      </div>
      <div class="stat-card">
        <h4>طلبات كورسات بانتظار المراجعة</h4>
        <div class="num" style="color:#38bdf8;">${pendingEnrollments}</div>
      </div>
    </div>

    <div class="admin-table-wrap" style="padding:1.5rem;">
      <h3 style="margin-bottom:1rem; font-weight:800;">⚡ أحدث طلبات الانضمام للكورسات (واتساب)</h3>
      ${renderEnrollmentsTable(cachedEnrollments.slice(0, 5))}
    </div>
  `;
}

// 2. تبويب إدارة المنشورات والوظائف (تفعيل "تم اكتمال العدد" + معاينة بروفايل الناشر)
function renderPostsTab(container) {
  const rows = cachedPosts.map(post => {
    const isCompleted = post.status === 'completed';
    return `
      <tr>
        <td>
          <strong>${post.title || 'بدون عنوان'}</strong><br>
          <small style="color:#94a3b8;">${post.location || ''} • ${post.category || ''}</small>
        </td>
        <td>
          <button class="btn btn-outline" style="color:#38bdf8; border-color:#38bdf8; padding:4px 10px; font-size:0.8rem;"
            onclick="viewUserProfile('${post.authorId || ''}')">
            👤 ${post.authorName || 'معاينة الناشر'}
          </button>
        </td>
        <td>
          <span class="badge ${isCompleted ? 'badge-completed' : 'badge-available'}">
            ${isCompleted ? '🔴 تم اكتمال العدد' : '🟢 متاح للتقديم'}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn ${isCompleted ? 'btn-primary' : 'btn-accent'}" style="padding:5px 12px; font-size:0.8rem;"
              onclick="togglePostCompleted('${post.id}', '${isCompleted ? 'available' : 'completed'}')">
              ${isCompleted ? '🔄 إعادة فتح المنشور' : '✅ تحديد كمكتمل العدد'}
            </button>
            <button class="btn btn-outline" style="color:#f87171; border-color:#f87171; padding:5px 10px; font-size:0.8rem;"
              onclick="adminDeletePost('${post.id}')">حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
      <h2 style="font-weight:900;">📢 إدارة المنشورات والوظائف (${cachedPosts.length})</h2>
      <button class="btn btn-accent" onclick="openNewPostModal()">+ إضافة منشور إداري</button>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>عنوان المنشور</th>
            <th>الناشر (اضغط للمعاينة)</th>
            <th>الحالة</th>
            <th>التحكم</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="4" style="text-align:center;">لا توجد منشورات</td></tr>'}</tbody>
      </table>
    </div>
  `;
}

// تغيير حالة المنشور بين "متاح" و "تم اكتمال العدد"
window.togglePostCompleted = async function(postId, newStatus) {
  try {
    await updateDoc(doc(db, "posts", postId), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
    await window.renderAdminTab('posts');
    if (window.loadPublicData) window.loadPublicData();
  } catch (e) {
    alert("حدث خطأ أثناء تحديث حالة المنشور: " + e.message);
  }
};

window.adminDeletePost = async function(postId) {
  if (!confirm("هل تريد حذف هذا المنشور نهائياً؟ (يفضل استخدام زر اكتمال العدد بدلاً من الحذف)")) return;
  await deleteDoc(doc(db, "posts", postId));
  await window.renderAdminTab('posts');
  if (window.loadPublicData) window.loadPublicData();
};

// 3. تبويب إدارة المستخدمين + الدخول على بروفايل أي مستخدم
function renderUsersTab(container) {
  const rows = cachedUsers.map(u => {
    const userPostsCount = cachedPosts.filter(p => p.authorId === u.id).length;
    return `
      <tr>
        <td>
          <strong>${u.fullName || u.name || 'مستخدم بدون اسم'}</strong><br>
          <small style="color:#94a3b8;">${u.email || ''}</small>
        </td>
        <td>${u.phone || u.whatsapp || 'غير مسجل'}</td>
        <td><span class="badge badge-category">${u.role === 'admin' ? 'مدير النظام' : 'عضو'}</span></td>
        <td>${userPostsCount} منشور</td>
        <td>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-accent" style="padding:5px 12px; font-size:0.8rem;" onclick="viewUserProfile('${u.id}')">
              👁️ دخول البروفايل
            </button>
            <button class="btn btn-outline" style="color:#fff; padding:5px 10px; font-size:0.8rem;"
              onclick="toggleUserBan('${u.id}', ${!u.isBanned})">
              ${u.isBanned ? '🔓 فك الحظر' : '🚫 حظر'}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <h2 style="font-weight:900; margin-bottom:1.5rem;">👥 إدارة المستخدمين والبروفايلات (${cachedUsers.length})</h2>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>الاسم والبريد</th>
            <th>الهاتف / واتساب</th>
            <th>الصلاحية</th>
            <th>النشاط</th>
            <th>إجراءات الإدارة</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

// دالة معاينة البروفايل الكامل لأي مستخدم أو ناشر منشور
window.viewUserProfile = async function(userId) {
  const modal = document.getElementById('userProfileModal');
  const content = document.getElementById('userProfileContent');
  modal.classList.add('open');

  if (!userId) {
    content.innerHTML = `<p style="color:var(--danger);">هذا المنشور نُشر بواسطة الإدارة أو حساب غير مرتبط بمعرف مستخدم.</p>`;
    return;
  }

  content.innerHTML = `<p style="text-align:center; padding:2rem;">جاري جلب بيانات البروفايل...</p>`;

  try {
    const userSnap = await getDoc(doc(db, "users", userId));
    const u = userSnap.exists() ? userSnap.data() : { fullName: 'مستخدم غير موجود' };
    const userPosts = cachedPosts.filter(p => p.authorId === userId);
    const userCourses = cachedEnrollments.filter(e => e.userId === userId);

    const cleanPhone = (u.whatsapp || u.phone || '').replace(/[^0-9]/g, '');

    content.innerHTML = `
      <div style="background:#f8fafc; padding:1.25rem; border-radius:12px; border:1px solid #e2e8f0; margin-bottom:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:start; flex-wrap:wrap; gap:10px;">
          <div>
            <h3 style="font-weight:900; color:var(--primary);">${u.fullName || u.name || 'عضو مسجل'}</h3>
            <p style="color:var(--text-muted); font-size:0.9rem;">📧 ${u.email || 'لا يوجد بريد'}</p>
            <p style="color:var(--text-muted); font-size:0.9rem;">📱 الهاتف/واتساب: <strong>${u.whatsapp || u.phone || 'غير مضاف'}</strong></p>
            <p style="color:var(--text-muted); font-size:0.9rem;">📍 الدولة/المدينة: ${u.location || 'غير محدد'}</p>
          </div>
          ${cleanPhone ? `<a href="https://wa.me/${cleanPhone}" target="_blank" class="btn btn-whatsapp">💬 مراسلة واتساب</a>` : ''}
        </div>
      </div>

      <h4 style="font-weight:800; margin-bottom:0.6rem;">📢 منشورات هذا العضو (${userPosts.length}):</h4>
      <div style="margin-bottom:1.25rem; max-height:160px; overflow-y:auto;">
        ${userPosts.length ? userPosts.map(p => `
          <div style="padding:8px 12px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:6px; display:flex; justify-content:space-between;">
            <span>${p.title}</span>
            <span class="badge ${p.status === 'completed' ? 'badge-completed' : 'badge-available'}">
              ${p.status === 'completed' ? 'مكتمل العدد' : 'متاح'}
            </span>
          </div>
        `).join('') : '<p style="color:#64748b; font-size:0.85rem;">لم ينشر أي إعلانات بعد.</p>'}
      </div>

      <h4 style="font-weight:800; margin-bottom:0.6rem;">🎓 الكورسات المسجل بها (${userCourses.length}):</h4>
      <div>
        ${userCourses.length ? userCourses.map(c => `
          <div style="padding:8px 12px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:6px; display:flex; justify-content:space-between;">
            <span>${c.courseTitle} (واتساب: ${c.whatsapp})</span>
            <strong>${c.status === 'approved' ? '✅ مقبول' : '⏳ قيد المراجعة'}</strong>
          </div>
        `).join('') : '<p style="color:#64748b; font-size:0.85rem;">لا توجد اشتراكات في الكورسات.</p>'}
      </div>
    `;
  } catch (err) {
    content.innerHTML = `<p style="color:red;">خطأ في تحميل البروفايل: ${err.message}</p>`;
  }
};

window.toggleUserBan = async function(userId, banState) {
  await updateDoc(doc(db, "users", userId), { isBanned: banState });
  await window.renderAdminTab('users');
};

// 4. تبويب إدارة الكورسات والمشتركين (بدون بث مباشر - إدارة عبر واتساب)
function renderCoursesTab(container) {
  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:1.5rem;">
      <h2 style="font-weight:900;">🎓 إدارة الكورسات وطلبات الانضمام</h2>
      <button class="btn btn-accent" onclick="showAddCoursePrompt()">+ إضافة كورس جديد</button>
    </div>

    <div class="admin-table-wrap" style="padding:1.25rem; margin-bottom:2rem;">
      <h3 style="margin-bottom:1rem; font-weight:800;">📋 طلبات التسجيل والدفع (أرقام الواتساب لإضافتهم للجروب)</h3>
      ${renderEnrollmentsTable(cachedEnrollments)}
    </div>

    <div class="admin-table-wrap" style="padding:1.25rem;">
      <h3 style="margin-bottom:1rem; font-weight:800;">📚 الكورسات المنشورة حالياً (${cachedCourses.length})</h3>
      <table class="admin-table">
        <thead>
          <tr><th>اسم الكورس</th><th>المدرب</th><th>السعر</th><th>رابط جروب الواتساب (للإدارة)</th><th>حذف</th></tr>
        </thead>
        <tbody>
          ${cachedCourses.map(c => `
            <tr>
              <td><strong>${c.title}</strong></td>
              <td>${c.instructor || 'منصة آفاق'}</td>
              <td>${c.price || 'مجاني'}</td>
              <td><a href="${c.whatsappGroupLink || '#'}" target="_blank" style="color:#38bdf8;">${c.whatsappGroupLink ? 'فتح الجروب' : 'غير مضاف'}</a></td>
              <td><button class="btn btn-outline" style="color:#f87171; border-color:#f87171; padding:4px 10px;" onclick="deleteCourse('${c.id}')">حذف</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderEnrollmentsTable(list) {
  if (!list.length) return `<p style="color:#94a3b8;">لا توجد طلبات تسجيل حالياً.</p>`;
  return `
    <table class="admin-table">
      <thead>
        <tr>
          <th>المتدرب</th>
          <th>الكورس</th>
          <th>رقم الواتساب الإجباري</th>
          <th>إيصال الدفع</th>
          <th>الحالة والإجراء</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(e => {
          const cleanWa = (e.whatsapp || '').replace(/[^0-9]/g, '');
          return `
            <tr>
              <td><strong>${e.fullName}</strong></td>
              <td>${e.courseTitle}</td>
              <td dir="ltr" style="text-align:right; font-weight:800; color:#34d399;">${e.whatsapp}</td>
              <td>
                ${e.receiptUrl ? `<a href="${e.receiptUrl}" target="_blank" class="btn btn-outline" style="color:#fff; padding:4px 10px; font-size:0.8rem;">🖼️ عرض الإيصال</a>` : 'لا يوجد'}
              </td>
              <td>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <a href="https://wa.me/${cleanWa}?text=${encodeURIComponent('أهلاً بك في منصة آفاق، تم تأكيد اشتراكك في كورس: ' + e.courseTitle)}"
                     target="_blank" class="btn btn-whatsapp" style="padding:5px 10px; font-size:0.8rem;">
                     💬 واتساب
                  </a>
                  ${e.status !== 'approved' ? `
                    <button class="btn btn-accent" style="padding:5px 10px; font-size:0.8rem;"
                      onclick="approveEnrollment('${e.id}', '${e.userId || ''}', '${e.fullName}', '${e.courseTitle}')">
                      ✅ تأكيد وإصدار شهادة
                    </button>
                  ` : `<span class="badge badge-available">مؤكد ومعتمد</span>`}
                </div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

// إضافة كورس جديد سريع
window.showAddCoursePrompt = async function() {
  const title = prompt("اسم الكورس التدريبي:");
  if (!title) return;
  const price = prompt("سعر الكورس (مثال: 500 جنيه أو 100 درهم):", "500 جنيه");
  const instructor = prompt("اسم المحاضر:", "أكاديمية آفاق");
  const whatsappGroupLink = prompt("رابط جروب الواتساب الخاص بالكورس (اختياري):", "");

  await addDoc(collection(db, "courses"), {
    title,
    price,
    instructor,
    whatsappGroupLink,
    createdAt: serverTimestamp()
  });
  await window.renderAdminTab('courses');
  if (window.loadPublicData) window.loadPublicData();
};

window.deleteCourse = async function(courseId) {
  if (!confirm("حذف هذا الكورس؟")) return;
  await deleteDoc(doc(db, "courses", courseId));
  await window.renderAdminTab('courses');
  if (window.loadPublicData) window.loadPublicData();
};

// تأكيد الدفع وإصدار شهادة برقم تحقق فريد
window.approveEnrollment = async function(enrollId, userId, fullName, courseTitle) {
  const certCode = 'AFAQ-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  await updateDoc(doc(db, "courseEnrollments", enrollId), {
    status: 'approved',
    certificateCode: certCode,
    approvedAt: serverTimestamp()
  });

  await addDoc(collection(db, "certificates"), {
    userId,
    fullName,
    courseTitle,
    certificateCode: certCode,
    issuedAt: serverTimestamp()
  });

  alert(`تم تأكيد اشتراك (${fullName}) بنجاح!\nكود الشهادة المعتمد: ${certCode}`);
  await window.renderAdminTab('courses');
};

// 5. تبويب الشهادات الصادرة
async function renderCertificatesTab(container) {
  const snap = await getDocs(query(collection(db, "certificates"), orderBy("issuedAt", "desc")));
  const certs = snap.docs.map(d => d.data());

  container.innerHTML = `
    <h2 style="font-weight:900; margin-bottom:1.5rem;">🏅 سجل الشهادات المعتمدة (${certs.length})</h2>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>كود التحقق</th><th>اسم المتدرب</th><th>الكورس</th></tr></thead>
        <tbody>
          ${certs.map(c => `
            <tr>
              <td><strong style="color:#fbbf24;">${c.certificateCode}</strong></td>
              <td>${c.fullName}</td>
              <td>${c.courseTitle}</td>
            </tr>
          `).join('') || '<tr><td colspan="3" style="text-align:center;">لا توجد شهادات مصدرة بعد</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}
