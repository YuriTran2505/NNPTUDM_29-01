const API_URL = 'http://localhost:3000';

// fallback khi không có API
let useLocal = false;
let localPosts = [];

function generateNextId(list) {
    let maxId = 0;
    if (list.length > 0) {
        maxId = Math.max(...list.map(item => parseInt(item.id) || 0));
    }
    return (maxId + 1).toString();
}

function ClearPostForm() {
    document.getElementById("id_txt").value = "";
    document.getElementById("title_txt").value = "";
    document.getElementById("views_txt").value = "";
}

function ClearCommentForm() {
    document.getElementById("comment_id_txt").value = "";
    document.getElementById("comment_text_txt").value = "";
}

async function Load() {
    try {
        let res = await fetch(`${API_URL}/posts`);
        if (!res.ok) throw new Error('API error');
        let data = await res.json();
        useLocal = false;
        renderPosts(data);
        return;
    } catch (error) {
        console.warn('API unreachable, switching to local mode:', error.message);
        useLocal = true;
        await loadLocalPosts();
        renderPosts(localPosts);
        return;
    }
}

function renderPosts(data) {
    let body = document.getElementById("table-body");
    body.innerHTML = "";

    for (const post of data) {
        let rowClass = post.isDeleted ? 'deleted' : '';

        let deleteActionBtn = post.isDeleted 
            ? `<input value="✓ Khôi phục" class="btn-action btn-success" type="button" onclick="RestorePost('${post.id}')" title="Khôi phục bài viết" />` 
            : `<input value="✕ Xóa" class="btn-action btn-danger" type="button" onclick="DeletePost('${post.id}')" title="Xoá tạm thời" />`;

        let commentBtn = !post.isDeleted 
            ? `<input value="💬 Bình luận" class="btn-action btn-warning" type="button" onclick="ShowComments('${post.id}')" />` 
            : `<span class="status-text">Bị khoá</span>`;

        let editBtn = !post.isDeleted 
            ? `<input value="✏️ Sửa" class="btn-action btn-primary" type="button" onclick="FillPostForm('${post.id}', '${post.title}', '${post.views}')" />` 
            : `<span class="status-text">Chỉ đọc</span>`;

        body.innerHTML += `
            <tr class="${rowClass}">
                <td><strong>${post.id}</strong></td>
                <td>${post.title}</td>
                <td>${post.views}</td>
                <td>
                    ${editBtn}
                    ${commentBtn}
                    ${deleteActionBtn}
                </td>
            </tr>`;
    }
}

async function loadLocalPosts() {
    const saved = localStorage.getItem('posts');
    if (saved) {
        try {
            localPosts = JSON.parse(saved);
            return;
        } catch (e) {
            localPosts = [];
        }
    }

    try {
        const res = await fetch('db.json');
        if (!res.ok) throw new Error('db.json not found');
        const data = await res.json();
        if (Array.isArray(data)) {
            localPosts = data.map(p => ({
                id: String(p.id),
                title: p.title,
                views: p.views || 0,
                isDeleted: p.isDeleted || false,
                comments: p.comments || []
            }));
            localStorage.setItem('posts', JSON.stringify(localPosts));
        } else {
            localPosts = [];
        }
    } catch (e) {
        localPosts = [];
    }
}

async function Save() {
    let id = document.getElementById("id_txt").value;
    let title = document.getElementById("title_txt").value;
    let views = document.getElementById("views_txt").value;
    
    if (!title) return alert("Vui lòng nhập Title!");
    let method, url, body;

    if (useLocal) {
        if (id) {
            const idx = localPosts.findIndex(p => p.id === id);
            if (idx !== -1) {
                localPosts[idx].title = title;
                localPosts[idx].views = views;
            }
        } else {
            const newId = generateNextId(localPosts);
            localPosts.push({ id: newId, title, views, isDeleted: false, comments: [] });
        }
        localStorage.setItem('posts', JSON.stringify(localPosts));
        ClearPostForm();
        renderPosts(localPosts);
        return;
    }

    if (id) {
        method = 'PATCH'; 
        url = `${API_URL}/posts/${id}`;
        body = { title: title, views: views };
    } else {
        let postsRes = await fetch(`${API_URL}/posts`);
        let posts = await postsRes.json();
        let newId = generateNextId(posts);

        method = 'POST';
        url = `${API_URL}/posts`;
        body = { id: newId, title: title, views: views, isDeleted: false };
    }

    await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    ClearPostForm();
    Load();
}

function FillPostForm(id, title, views) {
    document.getElementById("id_txt").value = id;
    document.getElementById("title_txt").value = title;
    document.getElementById("views_txt").value = views;
}

// Xoá mềm (Soft Delete)
async function DeletePost(id) {
    if(!confirm("Bạn có chắc muốn xoá bài viết này? (Có thể khôi phục)")) return;
    if (useLocal) {
        const p = localPosts.find(x => x.id === id);
        if (p) p.isDeleted = true;
        localStorage.setItem('posts', JSON.stringify(localPosts));
        if(document.getElementById("id_txt").value === id) {
            ClearPostForm();
        }
        renderPosts(localPosts);
        return;
    }

    await fetch(`${API_URL}/posts/${id}`, {
        method: 'PATCH',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDeleted: true })
    });
    
    if(document.getElementById("id_txt").value === id) {
        ClearPostForm();
    }
    
    Load();
}

// Khôi phục (Restore)
async function RestorePost(id) {
    if(!confirm("Khôi phục lại bài viết này?")) return;
    if (useLocal) {
        const p = localPosts.find(x => x.id === id);
        if (p) p.isDeleted = false;
        localStorage.setItem('posts', JSON.stringify(localPosts));
        renderPosts(localPosts);
        return;
    }

    await fetch(`${API_URL}/posts/${id}`, {
        method: 'PATCH',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDeleted: false })
    });
    
    Load();
}

async function ShowComments(postId) {
    document.getElementById("post-detail").classList.add("show");
    document.getElementById("current_post_id_hidden").value = postId; 
    document.getElementById("display_post_id").innerText = postId;
    ClearCommentForm();
    LoadComments(postId);
}

async function LoadComments(postId) {
    let body = document.getElementById("comments-body");
    body.innerHTML = "";

    if (useLocal) {
        const post = localPosts.find(p => p.id === postId);
        if (!post) return;
        for (const comment of (post.comments || [])) {
            if (!comment.isDeleted) {
                body.innerHTML += `
                <tr>
                    <td>${comment.id}</td>
                    <td>${comment.content || comment.text}</td>
                    <td>
                        <input value="✏️ Sửa" class="btn-action btn-primary" type="button" onclick="EditComment('${comment.id}', '${comment.content || comment.text}')" />
                        <input value="✕ Xóa" class="btn-action btn-danger" type="button" onclick="DeleteComment('${comment.id}', '${postId}')" />
                    </td>
                </tr>`
            }
        }
        return;
    }

    let res = await fetch(`${API_URL}/comments?postId=${postId}`);
    let data = await res.json();
    for (const comment of data) {
        if (!comment.isDeleted) {
            body.innerHTML += `
            <tr>
                <td>${comment.id}</td>
                <td>${comment.text}</td>
                <td>
                    <input value="✏️ Sửa" class="btn-action btn-primary" type="button" onclick="EditComment('${comment.id}', '${comment.text}')" />
                    <input value="✕ Xóa" class="btn-action btn-danger" type="button" onclick="DeleteComment('${comment.id}', '${postId}')" />
                </td>
            </tr>`
        }
    }
}

async function SaveComment() {
    let postId = document.getElementById("current_post_id_hidden").value;
    let commentId = document.getElementById("comment_id_txt").value;
    let text = document.getElementById("comment_text_txt").value;

    if (!text) return alert("Nội dung comment không được để trống!");
    if (!postId) return alert("Lỗi: Không xác định được bài viết!");

    let method, url, body;

    if (useLocal) {
        const post = localPosts.find(p => p.id === postId);
        if (!post) return alert('Bài viết không tồn tại');
        if (commentId) {
            const c = post.comments.find(c => c.id === commentId);
            if (c) c.content = text;
        } else {
            const newId = generateNextId(post.comments || []);
            post.comments = post.comments || [];
            post.comments.push({ id: newId, content: text, isDeleted: false });
        }
        localStorage.setItem('posts', JSON.stringify(localPosts));
        ClearCommentForm();
        LoadComments(postId);
        return;
    }

    if (commentId) {
        method = 'PATCH';
        url = `${API_URL}/comments/${commentId}`;
        body = { text: text };
    } else {
        let commentsRes = await fetch(`${API_URL}/comments`); 
        let comments = await commentsRes.json();
        
        let newId = generateNextId(comments);

        method = 'POST';
        url = `${API_URL}/comments`;
        body = { 
            id: newId, 
            text: text, 
            postId: postId, 
            isDeleted: false 
        };
    }

    await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    ClearCommentForm();
    LoadComments(postId);
}

async function DeleteComment(commentId, postId) {
    if(!confirm("Xoá bình luận này?")) return;
    if (useLocal) {
        const post = localPosts.find(p => p.id === postId);
        if (!post) return;
        const c = post.comments.find(x => x.id === commentId);
        if (c) c.isDeleted = true;
        localStorage.setItem('posts', JSON.stringify(localPosts));
        LoadComments(postId);
        return;
    }

    await fetch(`${API_URL}/comments/${commentId}`, {
        method: 'PATCH',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDeleted: true })
    });

    LoadComments(postId);
}

function EditComment(id, text) {
    document.getElementById("comment_id_txt").value = id;
    document.getElementById("comment_text_txt").value = text;
}
Load();