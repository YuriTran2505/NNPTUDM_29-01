const apiUrl = "https://raw.githubusercontent.com/YuriTran2505/NNPTUDM_29-01/main/db.json";

fetch(apiUrl)
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(products => {
    const container = document.getElementById("productList");
    
    if (!container) {
      console.error("Lỗi: không tìm thấy container productList");
      return;
    }
    
    if (!Array.isArray(products)) {
      console.error("Lỗi: dữ liệu không phải là mảng");
      return;
    }

    products.forEach(item => {
      // Kiểm tra dữ liệu bắt buộc
      if (!item.title || item.price === undefined) {
        console.warn("Sản phẩm thiếu dữ liệu:", item);
        return;
      }
      
      const card = document.createElement("div");
      card.className = "card";
      
      // Kiểm tra images và category tồn tại
      const imageUrl = item.images?.[0] || "https://placehold.co/600x400";
      const categoryName = item.category?.name || "Không xác định";

      card.innerHTML = `
        <img src="${imageUrl}" alt="${item.title}">
        <h3>${item.title}</h3>
        <p class="price">$${item.price}</p>
        <p class="category">Danh mục: ${categoryName}</p>
        <p>${item.description || ""}</p>
      `;

      container.appendChild(card);
    });
  })
  .catch(err => {
    console.error("Lỗi load db.json:", err.message);
    const container = document.getElementById("productList");
    if (container) {
      container.innerHTML = `<p style="color: red;">Lỗi tải dữ liệu: ${err.message}</p>`;
    }
  });
