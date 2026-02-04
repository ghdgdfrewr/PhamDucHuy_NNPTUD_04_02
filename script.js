// script.js
let products = [];
let categories = [];
let filteredProducts = [];
let currentPage = 1;
let perPage = 10;
let sortBy = null;
let sortDir = 'asc';
let currentProduct = null;

const apiUrl = 'https://api.escuelajs.co/api/v1/products';
const categoriesUrl = 'https://api.escuelajs.co/api/v1/categories';

async function fetchCategories() {
    try {
        const response = await fetch(categoriesUrl);
        categories = await response.json();
        populateCategorySelect('viewCategory');
        populateCategorySelect('createCategory');
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

function populateCategorySelect(selectId) {
    const select = document.getElementById(selectId);
    select.innerHTML = '';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        select.appendChild(option);
    });
}

async function fetchProducts() {
    try {
        const response = await fetch(`${apiUrl}?limit=200&offset=0`);
        products = await response.json();
        renderTable();
    } catch (error) {
        console.error('Error fetching products:', error);
    }
}

function filterAndSortProducts() {
    const searchValue = document.getElementById('searchInput').value.toLowerCase();
    filteredProducts = products.filter(p => p.title.toLowerCase().includes(searchValue));

    if (sortBy) {
        filteredProducts.sort((a, b) => {
            let compare = 0;
            if (sortBy === 'title') {
                compare = a.title.localeCompare(b.title);
            } else if (sortBy === 'price') {
                compare = a.price - b.price;
            }
            return sortDir === 'asc' ? compare : -compare;
        });
    }
}

function renderTable() {
    filterAndSortProducts();
    const start = (currentPage - 1) * perPage;
    const end = start + perPage;
    const pageData = filteredProducts.slice(start, end);

    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '';
    pageData.forEach(p => {
        const tr = document.createElement('tr');
        tr.title = p.description;
        tr.innerHTML = `
            <td>${p.id}</td>
            <td>${p.title}</td>
            <td>${p.price}</td>
            <td>${p.category.name}</td>
            <td><img src="${p.images[0] || ''}" alt="Image" width="50" onerror="this.src='placeholder.jpg';"></td>
        `;
        tr.addEventListener('click', () => showViewModal(p));
        tbody.appendChild(tr);
    });

    renderPagination();
}

function renderPagination() {
    const totalPages = Math.ceil(filteredProducts.length / perPage);
    const pagination = document.getElementById('pagination');
    pagination.innerHTML = '';
    for (let i = 1; i <= totalPages; i++) {
        const li = document.createElement('li');
        li.className = `page-item ${i === currentPage ? 'active' : ''}`;
        li.innerHTML = `<a class="page-link" href="#">${i}</a>`;
        li.addEventListener('click', (e) => {
            e.preventDefault();
            currentPage = i;
            renderTable();
        });
        pagination.appendChild(li);
    }
}

function showViewModal(p) {
    currentProduct = p;
    document.getElementById('viewId').value = p.id;
    document.getElementById('viewTitle').value = p.title;
    document.getElementById('viewPrice').value = p.price;
    document.getElementById('viewDescription').value = p.description;
    document.getElementById('viewCategory').value = p.category.id;
    document.getElementById('viewImages').value = p.images.join(',');
    
    const preview = document.getElementById('viewImagesPreview');
    preview.innerHTML = '';
    p.images.forEach(img => {
        const imgElem = document.createElement('img');
        imgElem.src = img;
        imgElem.width = 100;
        imgElem.className = 'm-1';
        preview.appendChild(imgElem);
    });

    // Disable inputs initially
    setFormDisabled('viewForm', true);
    document.getElementById('editButton').style.display = 'block';
    document.getElementById('saveButton').style.display = 'none';

    new bootstrap.Modal(document.getElementById('viewModal')).show();
}

function setFormDisabled(formId, disabled) {
    const form = document.getElementById(formId);
    Array.from(form.elements).forEach(elem => {
        if (elem.tagName !== 'BUTTON') elem.disabled = disabled;
    });
}

async function updateProduct() {
    const updated = {
        title: document.getElementById('viewTitle').value,
        price: Number(document.getElementById('viewPrice').value),
        description: document.getElementById('viewDescription').value,
        categoryId: Number(document.getElementById('viewCategory').value),
        images: document.getElementById('viewImages').value.split(',').map(url => url.trim())
    };

    try {
        const response = await fetch(`${apiUrl}/${currentProduct.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updated)
        });
        if (response.ok) {
            fetchProducts();
            bootstrap.Modal.getInstance(document.getElementById('viewModal')).hide();
        } else {
            alert('Update failed');
        }
    } catch (error) {
        console.error('Error updating product:', error);
    }
}

async function createProduct() {
    const newProduct = {
        title: document.getElementById('createTitle').value,
        price: Number(document.getElementById('createPrice').value),
        description: document.getElementById('createDescription').value,
        categoryId: Number(document.getElementById('createCategory').value),
        images: document.getElementById('createImages').value.split(',').map(url => url.trim())
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newProduct)
        });
        if (response.ok) {
            fetchProducts();
            bootstrap.Modal.getInstance(document.getElementById('createModal')).hide();
            document.getElementById('createForm').reset();
        } else {
            alert('Create failed');
        }
    } catch (error) {
        console.error('Error creating product:', error);
    }
}

function exportCSV() {
    filterAndSortProducts();
    const start = (currentPage - 1) * perPage;
    const end = start + perPage;
    const pageData = filteredProducts.slice(start, end);

    let csv = 'ID,Title,Price,Category,Images\n';
    pageData.forEach(p => {
        csv += `${p.id},"${p.title.replace(/"/g, '""')}",${p.price},${p.category.name},"${p.images.join(',')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.csv';
    a.click();
    URL.revokeObjectURL(url);
}

// Event Listeners
document.getElementById('searchInput').addEventListener('input', () => {
    currentPage = 1;
    renderTable();
});

document.getElementById('perPageSelect').addEventListener('change', (e) => {
    perPage = Number(e.target.value);
    currentPage = 1;
    renderTable();
});

document.getElementById('sortTitle').addEventListener('click', () => {
    if (sortBy === 'title') {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
        sortBy = 'title';
        sortDir = 'asc';
    }
    renderTable();
});

document.getElementById('sortPrice').addEventListener('click', () => {
    if (sortBy === 'price') {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
        sortBy = 'price';
        sortDir = 'asc';
    }
    renderTable();
});

document.getElementById('exportButton').addEventListener('click', exportCSV);

document.getElementById('editButton').addEventListener('click', () => {
    setFormDisabled('viewForm', false);
    document.getElementById('editButton').style.display = 'none';
    document.getElementById('saveButton').style.display = 'block';
    document.getElementById('viewImagesPreview').style.display = 'none';
});

document.getElementById('saveButton').addEventListener('click', updateProduct);

document.getElementById('createSaveButton').addEventListener('click', createProduct);

// Initial fetch
fetchCategories();
fetchProducts();