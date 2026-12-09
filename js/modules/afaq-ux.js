// ============================================================================
// AFAQ | آفاق - النواة الرئيسية وتجربة المستخدم والكتالوجات (afaq-ux.js)
// ============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, getDocs, setDoc, addDoc,
  query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { checkAdminAccess } from './admin-panel.js';

// ⚠️ ضع بيانات مشروع Firebase الخاصة بمنصة آفاق هنا:
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

let allPosts = [];
let allCourses = [];
let selectedCategory = 'all';

// مراقبة حالة تسجيل الدخول
onAuthStateChanged(auth, async (user) => {
  const btnAuth = document.getElementById('btnAuthAction');
  if (user) {
    btnAuth.textContent = `👤 ${user.displayName ? user.displayName.split(' ')[0] : 'حسابي'}`;
    // حفظ/تحديث بيانات المستخدم في قاعدة البيانات ليتمكن المدير من معاينة بروفايله
    await setDoc(doc(db, "users", user.uid), {
      fullName: user.displayName || 'مستخدم آفاق',
      email: user.email || '',
      photoURL: user.photoURL || '',
      lastSeen: serverTimestamp()
    }, { merge: true });

    await checkAdminAccess(user);
  } else {
    btnAuth.textContent = 'دخول / حسابي';
    const btnAdmin = document.getElementById('btnAdminPanel');
    if (btnAdmin) btnAdmin.style.display = 'none';
  }
});

// تسجيل الدخول أو الخروج السريع
window.openAuthModal = async function() {
  if (auth.currentUser) {
    if (confirm(`مسجل الدخول باسم: ${auth.currentUser.displayName}\nهل تريد تسجيل الخروج؟`)) {
      await signOut(auth);
      window.switchView('home');
    }
  } else {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }
};

// التبديل بين الواجهة العامة ولوحة الإدارة
window.switchView = function(viewName) {
  const pub = document.getElementById('publicView');
  const adm = document.getElementById('adminView');
  if (viewName === 'admin') {
    pub.style.display = 'none';
    adm.style.display = 'block';
    window.renderAdminTab('overview');
  } else {
    adm.style.display = 'none';
    pub.style.display = 'block';
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// إدارة النوافذ الموحدة (يمنع تداخل النوافذ على الموبايل)
window.closeModal = function(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.remove('open');
  document.body.style.overflow = '';
};

window.openModal = function(modalId) {
  document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
  const el = document.getElementById(modalId);
  if (el) {
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
};

window.openNewPostModal = function() {
  if (!auth.currentUser) {
    alert("يرجى تسجيل الدخول أولاً لنشر إعلان جديد.");
    window.openAuthModal();
    return;
  }
  window.openModal('newPostModal');
};

// نشر إعلان جديد
window.submitNewPost = async function(e) {
  e.preventDefault();
  if (!auth.currentUser) return;

  const title = document.getElementById('postTitle').value.trim();
  const category = document.getElementById('postCategory').value;
  const location = document.getElementById('postLocation').value.trim();
  const contact = document.getElementById('postContact').value.trim();
  const description = document.getElementById('postDescription').value.trim();

  await addDoc(collection(db, "posts"), {
    title,
    category,
    location,
    contact,
    description,
    status: 'available', // الحالة الافتراضية متاح حتى تحولها الإدارة إلى completed
    authorId: auth.currentUser.uid,
    authorName: auth.currentUser.displayName || 'معلن معتمد',
    createdAt: serverTimestamp()
  });

  document.getElementById('newPostForm').reset();
  window.closeModal('newPostModal');
  await window.loadPublicData();
};

// تحميل المنشورات والكورسات للواجهة الرئيسية
window.loadPublicData = async function() {
  const postsGrid = document.getElementById('postsCatalogGrid');
  const coursesGrid = document.getElementById('coursesCatalogGrid');

  try {
    const [postsSnap, coursesSnap] = await Promise.all([
      getDocs(query(collection(db, "posts"), orderBy("createdAt", "desc"))),
      getDocs(query(collection(db, "courses"), orderBy("createdAt", "desc")))
    ]);

    allPosts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    allCourses = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    renderPostsCatalog(allPosts);
    renderCoursesCatalog(allCourses);
  } catch (err) {
    console.error("Error loading public data:", err);
    if (postsGrid) postsGrid.innerHTML = `<p style="color:var(--danger);">تعذر تحميل البيانات، تأكد من إعدادات Firebase.</p>`;
  }
};

// رسم بطاقات الوظائف والمنشورات (مع دعم شارة "تم اكتمال العدد")
function renderPostsCatalog(posts) {
  const grid = document.getElementById('postsCatalogGrid');
  if (!grid) return;

  if (!posts.length) {
    grid.innerHTML = `<p style="color:var(--text-muted); grid-column:1/-1; text-align:center; padding:2rem;">لا توجد منشورات مطابقة لبحثك حالياً.</p>`;
    return;
  }

  const categoryLabels = {
    construction: 'مقاولات وعمالة فنية',
    admin: 'إدارة ومحاسبة',
    agencies: 'مكاتب التوظيف',
    tourism: 'سياحة وتأشيرات'
  };

  grid.innerHTML = posts.map(post => {
    const isCompleted = post.status === 'completed';
    const cleanPhone = (post.contact || '').replace(/[^0-9]/g, '');
    const initial = (post.authorName || 'آ').charAt(0);

    return `
      <article class="card ${isCompleted ? 'is-completed' : ''}">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <span class="badge badge-category">${categoryLabels[post.category] || 'فرصة عمل'}</span>
            <span class="badge ${isCompleted ? 'badge-completed' : 'badge-available'}">
              ${isCompleted ? '🔴 تم اكتمال العدد' : '🟢 متاح للتقديم'}
            </span>
          </div>

          <div class="card-publisher" onclick="viewUserProfile('${post.authorId || ''}')" title="اضغط لعرض ملف الناشر">
            <div class="publisher-avatar">${initial}</div>
            <div>
              <strong style="font-size:0.9rem; display:block;">${post.authorName || 'منصة آفاق'}</strong>
              <small style="color:var(--text-muted);">اضغط لمعاينة الملف الشخصي</small>
            </div>
          </div>

          <h3 class="card-title">${post.title}</h3>
          <p style="font-size:0.9rem; color:#475569; line-height:1.6;">${post.description}</p>

          <div class="card-meta">
            <span>📍 ${post.location || 'غير محدد'}</span>
            <span>📞 ${isCompleted ? 'مغلق للاكتمال' : post.contact}</span>
          </div>
        </div>

        <div class="card-footer">
          ${isCompleted
            ? `<button class="btn btn-disabled" style="width:100%;" disabled>تم اكتمال العدد المطلوب</button>`
            : `<a href="https://wa.me/${cleanPhone}?text=${encodeURIComponent('مرحباً، أتواصل معك بخصوص إعلانك على منصة آفاق: ' + post.title)}"
                 target="_blank" class="btn btn-whatsapp" style="width:100%;">
                 💬 تواصل وتقديم الآن
               </a>`
          }
        </div>
      </article>
    `;
  }).join('');
}

// رسم بطاقات الكورسات (بدون بث مباشر - انضمام لجروب الواتساب)
function renderCoursesCatalog(courses) {
  const grid = document.getElementById('coursesCatalogGrid');
  if (!grid) return;

  if (!courses.length) {
    grid.innerHTML = `<p style="color:var(--text-muted); grid-column:1/-1; text-align:center; padding:2rem;">سيتم إضافة الكورسات التدريبية قريباً.</p>`;
    return;
  }

  grid.innerHTML = courses.map(c => `
    <article class="card">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <span class="badge badge-category">🎓 دورة تدريبية معتمدة</span>
          <strong style="color:var(--accent); font-size:1.05rem;">${c.price || 'مجاني'}</strong>
        </div>
        <h3 class="card-title">${c.title}</h3>
        <p style="font-size:0.9rem; color:#475569; margin-bottom:1rem;">
          تقديم: <strong>${c.instructor || 'أكاديمية آفاق'}</strong> • متابعة كاملة وتطبيق عملي عبر جروب الواتساب الخاص بالدفعة مع شهادة معتمدة برقم تحقق.
        </p>
      </div>
      <div class="card-footer">
        <button class="btn btn-primary" style="width:100%;" onclick="openCourseEnrollModal('${c.id}', '${c.title.replace(/'/g, "\\'")}')">
          📝 احجز مكانك وأضف رقم الواتساب
        </button>
      </div>
    </article>
  `).join('');
}

// الفلترة والبحث الفوري
window.setCategoryTab = function(btn, cat) {
  selectedCategory = cat;
  document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  window.applySearchFilters();
};

window.applySearchFilters = function() {
  const term = (document.getElementById('globalSearchInput')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('statusFilterSelect')?.value || 'all';

  const filtered = allPosts.filter(p => {
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'completed' && p.status === 'completed')
      || (statusFilter === 'available' && p.status !== 'completed');
    const matchesText = !term
      || (p.title || '').toLowerCase().includes(term)
      || (p.description || '').toLowerCase().includes(term)
      || (p.location || '').toLowerCase().includes(term);
    return matchesCat && matchesStatus && matchesText;
  });

  renderPostsCatalog(filtered);
};

// تشغيل التحميل عند فتح الصفحة
document.addEventListener('DOMContentLoaded', () => {
  window.loadPublicData();
});
