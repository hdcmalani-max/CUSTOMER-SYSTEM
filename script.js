// --- State Management ---
const DB_VERSION = 1;
const STORAGE_KEYS = {
    INVENTORY: 'pos_inventory',
    SALES: 'pos_sales',
    LAST_BILL_NO: 'pos_last_bill_no'
};

let inventory = JSON.parse(localStorage.getItem(STORAGE_KEYS.INVENTORY)) || [];
let salesHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES)) || [];
let lastBillNo = parseInt(localStorage.getItem(STORAGE_KEYS.LAST_BILL_NO)) || 1000;

let currentCart = [];
let editingItemId = null;

// --- DOM Elements ---
const views = {
    billing: document.getElementById('billing'),
    inventory: document.getElementById('inventory'),
    history: document.getElementById('history')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    updateDateDisplay();
    renderInventoryTable();
    renderProductList();
    renderHistoryTable();

    // Add event listener for inventory search
    document.getElementById('productSearch').addEventListener('input', (e) => {
        renderProductList(e.target.value);
    });
});

function updateDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', options);
}

// --- Navigation ---
function switchTab(tabName) {
    // Hide all tabs
    Object.values(views).forEach(view => {
        view.classList.remove('active');
        view.style.display = 'none';
    });

    // Show selected tab
    views[tabName].classList.add('active');
    views[tabName].style.display = 'block';

    // Update Sidebar Active State
    document.querySelectorAll('.nav-links li').forEach(li => {
        li.classList.remove('active');
        if (li.textContent.trim().toLowerCase().includes(tabName)) {
            li.classList.add('active');
        }
    });

    // Refresh Data
    if (tabName === 'inventory') renderInventoryTable();
    if (tabName === 'billing') renderProductList();
    if (tabName === 'history') renderHistoryTable();
}


// --- Inventory Management ---
function handleInventorySubmit(event) {
    event.preventDefault();

    const name = document.getElementById('itemName').value;
    const price = parseFloat(document.getElementById('itemPrice').value);
    const qty = parseInt(document.getElementById('itemQty').value);
    const id = document.getElementById('itemId').value;

    if (id) {
        // Update existing item
        const index = inventory.findIndex(item => item.id === id);
        if (index !== -1) {
            inventory[index] = { ...inventory[index], name, price, qty };
        }
        editingItemId = null;
        document.getElementById('cancelEditBtn').style.display = 'none';
    } else {
        // Add new item
        const newItem = {
            id: Date.now().toString(),
            name,
            price,
            qty
        };
        inventory.push(newItem);
    }

    saveInventory();
    renderInventoryTable();
    event.target.reset();
}

function saveInventory() {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
}

function deleteItem(id) {
    if (confirm('Are you sure you want to delete this item?')) {
        inventory = inventory.filter(item => item.id !== id);
        saveInventory();
        renderInventoryTable();
    }
}

function editItem(id) {
    const item = inventory.find(i => i.id === id);
    if (item) {
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemPrice').value = item.price;
        document.getElementById('itemQty').value = item.qty;
        document.getElementById('itemId').value = item.id;
        document.getElementById('cancelEditBtn').style.display = 'inline-block';
        editingItemId = id;
        switchTab('inventory'); // Ensure we are on inventory tab
    }
}

function resetForm() {
    document.getElementById('inventoryForm').reset();
    document.getElementById('itemId').value = '';
    document.getElementById('cancelEditBtn').style.display = 'none';
    editingItemId = null;
}

function renderInventoryTable() {
    const tbody = document.getElementById('inventoryTableBody');
    tbody.innerHTML = '';

    inventory.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.name}</td>
            <td>LKR ${item.price.toFixed(2)}</td>
            <td>${item.qty}</td>
            <td>
                <button class="btn-icon" onclick="editItem('${item.id}')">
                    <span class="material-icons-round">edit</span>
                </button>
                <button class="btn-icon delete" onclick="deleteItem('${item.id}')">
                    <span class="material-icons-round">delete</span>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// --- Billing System ---
function renderProductList(searchTerm = '') {
    const container = document.getElementById('productList');
    container.innerHTML = '';

    const filtered = inventory.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) && item.qty > 0
    );

    filtered.forEach(item => {
        const div = document.createElement('div');
        div.className = 'product-card';
        div.onclick = () => addToCart(item);
        div.innerHTML = `
            <div class="prod-info">
                <h4>${item.name}</h4>
                <p>LKR ${item.price.toFixed(2)}</p>
            </div>
            <div class="prod-stock">Stock: ${item.qty}</div>
        `;
        container.appendChild(div);
    });
}

function addToCart(item) {
    const existing = currentCart.find(i => i.id === item.id);

    if (existing) {
        if (existing.qty < item.qty) {
            existing.qty++;
        } else {
            alert('Not enough stock!');
            return;
        }
    } else {
        currentCart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            qty: 1,
            maxQty: item.qty
        });
    }
    renderCart();
}

function removeFromCart(id) {
    currentCart = currentCart.filter(item => item.id !== id);
    renderCart();
}

function updateCartQty(id, change) {
    const item = currentCart.find(i => i.id === id);
    if (item) {
        const newQty = item.qty + change;
        if (newQty > 0 && newQty <= item.maxQty) {
            item.qty = newQty;
        } else if (newQty === 0) {
            removeFromCart(id);
            return;
        }
    }
    renderCart();
}

function renderCart() {
    const container = document.getElementById('billItems');
    container.innerHTML = '';
    let total = 0;

    currentCart.forEach(item => {
        const itemTotal = item.price * item.qty;
        total += itemTotal;

        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span class="item-name">${item.name}</span>
            <div class="qty-controls">
                <button onclick="updateCartQty('${item.id}', -1)">-</button>
                <span>${item.qty}</span>
                <button onclick="updateCartQty('${item.id}', 1)">+</button>
            </div>
            <span>${item.price.toFixed(2)}</span>
            <span>${itemTotal.toFixed(2)}</span>
            <button class="remove-btn" onclick="removeFromCart('${item.id}')">&times;</button>
        `;
        container.appendChild(div);
    });

    document.getElementById('grandTotal').textContent = `LKR ${total.toFixed(2)}`;
}

function processSale() {
    if (currentCart.length === 0) {
        alert('Cart is empty!');
        return;
    }

    const totalAmount = currentCart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    lastBillNo++;
    localStorage.setItem(STORAGE_KEYS.LAST_BILL_NO, lastBillNo);

    const saleRecord = {
        billNo: lastBillNo,
        date: new Date().toISOString(),
        items: [...currentCart],
        total: totalAmount
    };

    // Update Inventory
    currentCart.forEach(cartItem => {
        const invItem = inventory.find(i => i.id === cartItem.id);
        if (invItem) {
            invItem.qty -= cartItem.qty;
        }
    });
    saveInventory();

    // Save Sale
    salesHistory.unshift(saleRecord);
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(salesHistory));

    // Show Invoice Modal
    showInvoice(saleRecord);

    // Reset Cart
    currentCart = [];
    renderCart();
    renderProductList(); // Refresh stock display
}


// --- Invoice & Printing ---
function showInvoice(sale) {
    const modal = document.getElementById('invoiceModal');
    const date = new Date(sale.date);

    document.getElementById('invDate').textContent = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    document.getElementById('invNo').textContent = sale.billNo;
    document.getElementById('invTotal').textContent = `LKR ${sale.total.toFixed(2)}`;

    const tbody = document.getElementById('invItems');
    tbody.innerHTML = '';

    sale.items.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td>${item.price.toFixed(2)}</td>
            <td>${(item.price * item.qty).toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });

    modal.style.display = 'flex';
}

function closeInvoiceModal() {
    document.getElementById('invoiceModal').style.display = 'none';
}

function printInvoice() {
    const printContent = document.getElementById('printableInvoice').innerHTML;
    const originalContent = document.body.innerHTML;

    // Create a hidden iframe for printing to avoid messing up the current page styles
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Print Invoice</title>');
    printWindow.document.write('<link rel="stylesheet" href="styles.css">'); // Pass styles
    printWindow.document.write('</head><body>');
    printWindow.document.write(printContent);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.focus();

    // Wait for styles to load
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
    }, 500);
}

// --- Sales History ---
function renderHistoryTable() {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';

    salesHistory.forEach(sale => {
        const date = new Date(sale.date).toLocaleDateString();
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${sale.billNo}</td>
            <td>${date}</td>
            <td>${sale.items.length} items</td>
            <td>LKR ${sale.total.toFixed(2)}</td>
            <td>
                <button class="btn-sm btn-secondary" onclick="reprintBill(${sale.billNo})">
                    <span class="material-icons-round" style="font-size: 16px;">print</span> Reprint
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function reprintBill(billNo) {
    const sale = salesHistory.find(s => s.billNo === billNo);
    if (sale) {
        showInvoice(sale);
    } else {
        alert('Invoice not found!');
    }
}
