const apiUrl = "db.json";

let products = [];
let filteredProducts = [];

fetch(apiUrl)
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(data => {
    if (!Array.isArray(data)) throw new Error("Dữ liệu không phải mảng");

    products = data;
    filteredProducts = [...products];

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

    tbody.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td>
          <img src="${imageUrl}" width="80" class="rounded">
        </td>
        <td>${item.title}</td>
        <td>${categoryName}</td>
        <td>$${item.price}</td>
        <td>
          <button class="btn btn-sm btn-warning">Sửa</button>
          <button class="btn btn-sm btn-danger">Xóa</button>
        </td>
      </tr>
    `;
  });

  document.getElementById("productCount").innerText = data.length;
}

let filterState = {
  keyword: "",
  sortType: "none", 
};

function applyFilters() {
  let result = [...products];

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

