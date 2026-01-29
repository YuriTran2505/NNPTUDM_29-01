const apiUrl = "db.json";

let products = [];
let filteredProducts = [];
// posts: normalized objects derived from products, persisted to localStorage for CRUD
let posts = [];

fetch(apiUrl)
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(data => {
    if (!Array.isArray(data)) throw new Error("Dữ liệu không phải mảng");

    products = data;

    // load posts from localStorage if exists, otherwise convert products -> posts
    const saved = localStorage.getItem('posts');
    if (saved) {
      try {
        posts = JSON.parse(saved);
      } catch (e) {
        posts = [];
      }
    }

    if (!posts || posts.length === 0) {
      posts = products.map(p => ({
        id: String(p.id),
        title: p.title,
        description: p.description,
        price: p.price,
        images: p.images || [],
        category: p.category || null,
        isDeleted: false,
        comments: []
      }));
      localStorage.setItem('posts', JSON.stringify(posts));
    }

    filteredProducts = [...posts];

    renderTable(filteredProducts);
  })
  .catch(err => {
    console.error("Lỗi load db.json:", err.message);
    document.getElementById("productList").innerHTML =
      `<tr><td colspan="6" class="text-danger text-center">
        Lỗi tải dữ liệu: ${err.message}
      </td></tr>`;
  });

/* ================= RENDER TABLE ================= */
function renderTable(data) {
  const tbody = document.getElementById("productList");
  tbody.innerHTML = "";

  data.forEach((item, index) => {
    const imageUrl = item.images?.[0] || "https://placehold.co/100x70";
    const categoryName = item.category?.name || "Không xác định";

    const deletedClass = item.isDeleted ? 'deleted' : '';
    const deletedNote = item.isDeleted ? ' (Đã xoá)' : '';

    tbody.innerHTML += `
      <tr class="${deletedClass}">
        <td>${index + 1}</td>
        <td>
          <img src="${imageUrl}" width="80" class="rounded">
        </td>
        <td>${item.title}${deletedNote}</td>
        <td>${categoryName}</td>
        <td>$${item.price}</td>
        <td>
          <button class="btn btn-sm btn-warning" onclick="editPostPrompt('${item.id}')">Sửa</button>
          <button class="btn btn-sm btn-danger" onclick="softDeletePost('${item.id}')">Xóa</button>
          <button class="btn btn-sm btn-secondary" onclick="showComments('${item.id}')">Comments</button>
        </td>
      </tr>
    `;
  });

  document.getElementById("productCount").innerText = data.length;
}

// Save posts to localStorage
function savePosts() {
  localStorage.setItem('posts', JSON.stringify(posts));
}

let filterState = {
  keyword: "",
  sortType: "none", 
};

function applyFilters() {
  let result = [...posts];

  if (filterState.keyword) {
    result = result.filter(p =>
      p.title.toLowerCase().includes(filterState.keyword.toLowerCase())
    );
  }

  if (filterState.sortType === "nameAsc") {
    result.sort((a, b) => a.title.localeCompare(b.title));
  } else if (filterState.sortType === "nameDesc") {
    result.sort((a, b) => b.title.localeCompare(a.title));
  } else if (filterState.sortType === "priceAsc") {
    result.sort((a, b) => a.price - b.price);
  } else if (filterState.sortType === "priceDesc") {
    result.sort((a, b) => b.price - a.price);
  }

  filteredProducts = result;
  renderTable(filteredProducts);
}

function searchByName(keyword) {
  filterState.keyword = keyword;
  applyFilters();
}

function sortBy(type) {
  if (type === "clear") {
    filterState.sortType = "none";
  } else if (type === "nameAsc" || type === "nameDesc") {
    filterState.sortType = type;
  } else if (type === "asc") {
    filterState.sortType = "priceAsc";
  } else if (type === "desc") {
    filterState.sortType = "priceDesc";
  }
  applyFilters();
}

/* ================= POSTS CRUD (soft-delete + create/edit) ================= */
function createPostPrompt() {
  const title = prompt('Tên sản phẩm:');
  if (!title) return;
  const description = prompt('Mô tả:') || '';
  const priceInput = prompt('Giá: (số)') || '0';
  const price = Number(priceInput) || 0;

  // id auto-increment (maxId + 1) and stored as string
  const maxId = posts.reduce((max, p) => Math.max(max, parseInt(p.id || '0', 10)), 0);
  const newId = String(maxId + 1);

  const newPost = {
    id: newId,
    title,
    description,
    price,
    images: [],
    category: null,
    isDeleted: false,
    comments: []
  };

  posts.push(newPost);
  savePosts();
  applyFilters();
}

function editPostPrompt(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return alert('Không tìm thấy sản phẩm');
  const title = prompt('Tên sản phẩm:', post.title);
  if (!title) return;
  const description = prompt('Mô tả:', post.description || '') || '';
  const priceInput = prompt('Giá:', post.price || '0') || '0';
  const price = Number(priceInput) || 0;

  post.title = title;
  post.description = description;
  post.price = price;
  savePosts();
  applyFilters();
}

function softDeletePost(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  if (post.isDeleted) {
    // restore
    if (!confirm('Khôi phục sản phẩm này?')) return;
    post.isDeleted = false;
  } else {
    if (!confirm('Xoá sản phẩm này (xoá mềm)?')) return;
    post.isDeleted = true;
  }
  savePosts();
  applyFilters();
}

/* ================= COMMENTS CRUD (stored inside each post.comments) ================= */
function showComments(postId) {
  const post = posts.find(p => p.id === postId);
  if (!post) return alert('Không tìm thấy sản phẩm');

  // List comments and simple CLI via prompt
  let list = 'Bình luận cho: ' + post.title + '\n';
  post.comments.forEach((c, i) => {
    const deletedMark = c.isDeleted ? ' [Đã xoá]' : '';
    list += `${i + 1}. (${c.id}) ${c.author || 'Anon'}: ${c.content}${deletedMark}\n`;
  });
  list += '\nChọn: 1=Thêm, 2=Sửa, 3=Xoá, 4=Thoát';
  const action = prompt(list);
  if (!action) return;
  if (action === '1') {
    const author = prompt('Tên tác giả:') || 'Anon';
    const content = prompt('Nội dung:');
    if (!content) return;
    const maxCommentId = post.comments.reduce((m, c) => Math.max(m, parseInt(c.id || '0', 10)), 0);
    const newComment = {
      id: String(maxCommentId + 1),
      author,
      content,
      isDeleted: false
    };
    post.comments.push(newComment);
    savePosts();
  } else if (action === '2') {
    const idx = Number(prompt('Số thứ tự comment cần sửa (1..):')) - 1;
    if (idx < 0 || idx >= post.comments.length) return alert('Không hợp lệ');
    const c = post.comments[idx];
    const content = prompt('Nội dung mới:', c.content);
    if (!content) return;
    c.content = content;
    savePosts();
  } else if (action === '3') {
    const idx = Number(prompt('Số thứ tự comment cần xoá (1..):')) - 1;
    if (idx < 0 || idx >= post.comments.length) return alert('Không hợp lệ');
    const c = post.comments[idx];
    if (!confirm('Xác nhận xoá (xoá mềm)?')) return;
    c.isDeleted = true;
    savePosts();
  }
  applyFilters();
}

