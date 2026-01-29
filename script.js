const apiUrl = "https://raw.githubusercontent.com/YuriTran2505/NNPTUDM_29-01/main/db.json";

fetch(apiUrl)
  .then(res => res.json())
  .then(products => {
    const container = document.getElementById("productList");

    products.forEach(item => {
      const card = document.createElement("div");
      card.className = "card";

      card.innerHTML = `
        <img src="${item.images[0]}" alt="${item.title}">
        <h3>${item.title}</h3>
        <p class="price">$${item.price}</p>
        <p class="category">Danh mục: ${item.category.name}</p>
        <p>${item.description}</p>
      `;

      container.appendChild(card);
    });
  })
  .catch(err => {
    console.error("Lỗi load db.json:", err);
  });
