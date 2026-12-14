//Исходный массив товаров (каталог). Корзина его не меняет
let goods = [];

//Корзина — отдельный массив. Позиция: { productId, quantity }
const cart = [];

//Текущее состояние каталога (применённые фильтры)
let currentCategory = "Все товары";
let priceOrder = ""; //"" — без сортировки, "asc" или "desc"
let searchText = ""; //применённый поисковый запрос
let minPrice = null; //null — нижней границы нет
let maxPrice = null; //null — верхней границы нет

//id выбранного товара (null — товар не выбран)
let selectedId = null;

// Элементы страницы
const productList = document.querySelector("#catalog");
const totalLabel = document.querySelector("#counter");
const filterMessage = document.querySelector("#filter-message");

const btnAll = document.querySelector("#btn-all");
const btnElectronics = document.querySelector("#btn-electronics");
const btnClothes = document.querySelector("#btn-clothes");
const btnHome = document.querySelector("#btn-home");
const btnCheapFirst = document.querySelector("#btn-asc");
const btnExpensiveFirst = document.querySelector("#btn-desc");

const searchInput = document.querySelector("#search-input");
const minInput = document.querySelector("#min-price");
const maxInput = document.querySelector("#max-price");
const btnApply = document.querySelector("#btn-apply");
const btnReset = document.querySelector("#btn-reset");

const detailsIdInput = document.querySelector("#details-id");
const btnDetails = document.querySelector("#btn-details");
const detailsInfo = document.querySelector("#details-info");
const btnAdd = document.querySelector("#btn-add");
const detailsMessage = document.querySelector("#details-message");

const cartList = document.querySelector("#cart-list");
const cartSummary = document.querySelector("#cart-summary");
const cartIdInput = document.querySelector("#cart-id");
const btnMinus = document.querySelector("#btn-minus");
const btnPlus = document.querySelector("#btn-plus");
const btnRemove = document.querySelector("#btn-remove");
const btnClear = document.querySelector("#btn-clear");
const cartMessage = document.querySelector("#cart-message");

//Загрузка товаров из products.json. Возвращает true при успехе, false при ошибке
async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`Ошибка HTTP: ${response.status}`);
    }
    const data = await response.json();

    if (!Array.isArray(data.goods)) {
      throw new Error("В products.json нет массива goods");
    }
    goods = data.goods;
    return true;
  } catch (error) {
    console.error("Ошибка при загрузке JSON:", error);
    productList.textContent = "Не удалось загрузить каталог товаров.";
    return false;
  }
}

//Вспомогательные функции

//Цена формата "85 000 ₽"
function formatPrice(price) {
  return price.toLocaleString("ru-RU") + " ₽";
}

//Показывает сообщение: isError = true - красным, false - зелёным
function setMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle("error", isError && text !== "");
  element.classList.toggle("ok", !isError && text !== "");
}

//Ищет товар каталога по id, возвращает объект или null
function findGood(id) {
  for (let i = 0; i < goods.length; i++) {
    if (goods[i].id === id) {
      return goods[i];
    }
  }
  return null;
}

//Ищет позицию корзины по id товара, возвращает индекс или -1
function findCartIndex(id) {
  for (let i = 0; i < cart.length; i++) {
    if (cart[i].productId === id) {
      return i;
    }
  }
  return -1;
}

//Читает id из поля: целое число, если ввод неверный то null
function readId(text) {
  const clean = text.trim();
  if (clean === "") {
    return null;
  }
  const number = Number(clean);
  if (!Number.isInteger(number)) {
    return null;
  }
  return number;
}

//Читает цену из поля: null - поле пустое, NaN - неверный ввод, иначе число
function readPrice(text) {
  const clean = text.replace(/\s/g, "").replace(",", ".");
  if (clean === "") {
    return null; // пустая граница, значит нет ограничения
  }
  const number = Number(clean);
  if (!Number.isFinite(number) || number < 0) {
    return NaN;
  }
  return number;
}

//Каталог: отбор, сортировка, вывод

//1. Отбор: категория + поиск + цена одновременно. Возвращает новый массив
function getFilteredGoods() {
  const matched = [];

  for (let i = 0; i < goods.length; i++) {
    const item = goods[i];

    const categoryOk = currentCategory === "Все товары" || item.category === currentCategory;
    const searchOk = item.name.toLowerCase().includes(searchText); //пустая строка подходит всем
    const minOk = minPrice === null || item.price >= minPrice;
    const maxOk = maxPrice === null || item.price <= maxPrice;

    if (categoryOk && searchOk && minOk && maxOk) {
      matched.push(item);
    }
  }

  return matched;
}

//2. Сортировка: меняет только отобранный список, исходный массив не трогает
function sortByPrice(items) {
  if (priceOrder === "asc") {
    items.sort(function (a, b) {
      return a.price - b.price;
    });
  } else if (priceOrder === "desc") {
    items.sort(function (a, b) {
      return b.price - a.price;
    });
  }

  return items;
}

//3. DOM: выводит список и количество найденных товаров
function renderList(items) {
  let text = "";

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    text += "ID " + item.id + " | " + item.name + " | " + item.category + " | " + formatPrice(item.price) + "\n";
  }

  if (items.length === 0) {
    text = "Товары не найдены";
  }

  productList.textContent = text; //старый текст заменяется целиком
  totalLabel.textContent = "Найдено: " + items.length;
}

//Общий порядок обновления: отбор > сортировка > DOM
function refreshCatalog() {
  const visible = getFilteredGoods();
  const ordered = sortByPrice(visible);
  renderList(ordered);
}

//Подсветка нажатых кнопок
function markActiveButtons() {
  btnAll.classList.toggle("active", currentCategory === "Все товары");
  btnElectronics.classList.toggle("active", currentCategory === "Электроника");
  btnClothes.classList.toggle("active", currentCategory === "Одежда");
  btnHome.classList.toggle("active", currentCategory === "Дом");
  btnCheapFirst.classList.toggle("active", priceOrder === "asc");
  btnExpensiveFirst.classList.toggle("active", priceOrder === "desc");
}

function setCategory(category) {
  currentCategory = category;
  markActiveButtons();
  refreshCatalog();
}

function setPriceOrder(direction) {
  priceOrder = direction;
  markActiveButtons();
  refreshCatalog();
}

//Поиск и фильтр по цене

//Кнопка Применить проверяет поля и после меняет состояние
function applyFilters() {
  const newMin = readPrice(minInput.value);
  const newMax = readPrice(maxInput.value);

  if (Number.isNaN(newMin) || Number.isNaN(newMax)) {
    setMessage(filterMessage, "Цена должна быть неотрицательным числом. Фильтр не применён.", true);
    return;
  }

  if (newMin !== null && newMax !== null && newMin > newMax) {
    setMessage(filterMessage, "Минимальная цена больше максимальной. Фильтр не применён.", true);
    return;
  }

  searchText = searchInput.value.trim().toLowerCase();
  minPrice = newMin;
  maxPrice = newMax;
  setMessage(filterMessage, "", false);
  refreshCatalog();
}

//Кнопка Сбросить фильтры корзина и выбранный товар не меняются
function resetFilters() {
  searchInput.value = "";
  minInput.value = "";
  maxInput.value = "";
  searchText = "";
  minPrice = null;
  maxPrice = null;
  currentCategory = "Все товары";
  priceOrder = "";
  setMessage(filterMessage, "", false);
  markActiveButtons();
  refreshCatalog();
}

//Информация о товаре

function showDetails() {
  const id = readId(detailsIdInput.value);
  const good = id === null ? null : findGood(id);

  if (good === null) {
    selectedId = null; //неверный id сбрасывает выбор
    detailsInfo.textContent = "Товар не выбран";
    setMessage(detailsMessage, "Товар с таким ID не найден. Введите существующий ID.", true);
    return;
  }

  selectedId = good.id;
  detailsInfo.textContent = "ID " + good.id + " | " + good.name + " | " + good.category + " | " + formatPrice(good.price);
  setMessage(detailsMessage, "", false);
}

//Корзина

//Пересчитывает список и итоги по массиву cart
function refreshCart() {
  let text = "";
  let units = 0;
  let total = 0;

  for (let i = 0; i < cart.length; i++) {
    const position = cart[i];
    const good = findGood(position.productId); //название и цену берём из каталога
    const cost = good.price * position.quantity;

    text += "ID " + good.id + " | " + good.name + " | " + formatPrice(good.price) +
      " × " + position.quantity + " = " + formatPrice(cost) + "\n";
    units += position.quantity;
    total += cost;
  }

  if (cart.length === 0) {
    text = "Корзина пуста";
  }

  cartList.textContent = text;
  cartSummary.textContent = "Позиций: " + cart.length + " | Единиц: " + units + " | ИТОГО: " + formatPrice(total);
  refreshCheckoutIfOpen(); //если открыта форма заказа, обновляем и её
}

function addToCart() {
  const good = selectedId === null ? null : findGood(selectedId);

  if (good === null) {
    setMessage(detailsMessage, "Сначала выберите товар кнопкой «Подробнее».", true);
    return;
  }

  const index = findCartIndex(good.id);
  if (index === -1) {
    cart.push({ productId: good.id, quantity: 1 }); //новая позиция
  } else {
    cart[index].quantity++; //повторный товар только +1, строка не дублируется
  }

  cartIdInput.value = good.id;
  setMessage(detailsMessage, "«" + good.name + "» добавлен в корзину.", false);
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

//Находит позицию корзины по id из поля, при ошибке показывает сообщение и возвращает -1
function findPositionFromInput() {
  const id = readId(cartIdInput.value);

  if (id === null) {
    setMessage(cartMessage, "Введите ID позиции корзины (целое число).", true);
    return -1;
  }

  const index = findCartIndex(id);
  if (index === -1) {
    setMessage(cartMessage, "В корзине нет товара с ID " + id + ".", true);
  }
  return index;
}

function increaseQuantity() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  cart[index].quantity++;
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function decreaseQuantity() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  if (cart[index].quantity === 1) {
    cart.splice(index, 1); //при количестве 1 позиция удаляется
  } else {
    cart[index].quantity--;
  }

  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function removePosition() {
  const index = findPositionFromInput();
  if (index === -1) {
    return;
  }

  cart.splice(index, 1);
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

function clearCart() {
  cart.length = 0; //каталог и фильтры не затрагиваются
  setMessage(cartMessage, "", false);
  persistCart();
  refreshCart();
}

//Обработчики кликов

btnAll.addEventListener("click", function () {
  setCategory("Все товары");
});

btnElectronics.addEventListener("click", function () {
  setCategory("Электроника");
});

btnClothes.addEventListener("click", function () {
  setCategory("Одежда");
});

btnHome.addEventListener("click", function () {
  setCategory("Дом");
});

btnCheapFirst.addEventListener("click", function () {
  setPriceOrder("asc");
});

btnExpensiveFirst.addEventListener("click", function () {
  setPriceOrder("desc");
});

btnApply.addEventListener("click", applyFilters);
btnReset.addEventListener("click", resetFilters);
btnDetails.addEventListener("click", showDetails);
btnAdd.addEventListener("click", addToCart);
btnPlus.addEventListener("click", increaseQuantity);
btnMinus.addEventListener("click", decreaseQuantity);
btnRemove.addEventListener("click", removePosition);
btnClear.addEventListener("click", clearCart);

//v3.0: разделы, профиль, заказы, localStorage

//Ключи localStorage
const KEY_PROFILE = "os_profile";
const KEY_CART = "os_cart";
const KEY_ORDERS = "os_orders";

const GOOGLE_CLIENT_ID = "938559387227-v6n2htkm2ct3fppcl591gtjv3ssmjird.apps.googleusercontent.com";
const googleMessage = document.querySelector("#google-message");

const PAYMENT_METHODS = ["Debit", "Credit"];
const ORDER_STATUS = "DEMO_CREATED";

//Состояние v3.0
let profile = null; //{ name, email } или null, если профиля нет
let isLoggedIn = false; //временное состояние входа, в localStorage НЕ сохраняется
let orders = []; //массив заказов
let ordersBroken = false; //true, если сохранённые заказы повреждены: их нельзя перезаписывать
let catalogLoaded = false; //true, если products.json загружен

//Элементы страницы
const sectionCatalog = document.querySelector("#section-catalog");
const sectionCart = document.querySelector("#section-cart");
const sectionAccount = document.querySelector("#section-account");
const sectionHistory = document.querySelector("#section-history");

const navCatalog = document.querySelector("#nav-catalog");
const navCart = document.querySelector("#nav-cart");
const navAccount = document.querySelector("#nav-account");
const navHistory = document.querySelector("#nav-history");
const sectionBank = document.querySelector("#section-bank");
const navBank = document.querySelector("#nav-bank");

const guestBox = document.querySelector("#guest-box");
const userBox = document.querySelector("#user-box");
const registerForm = document.querySelector("#register-form");
const regNameInput = document.querySelector("#reg-name");
const regEmailInput = document.querySelector("#reg-email");
const registerMessage = document.querySelector("#register-message");
const loginForm = document.querySelector("#login-form");
const loginEmailInput = document.querySelector("#login-email");
const loginMessage = document.querySelector("#login-message");
const userInfo = document.querySelector("#user-info");
const userOrdersCount = document.querySelector("#user-orders-count");
const btnLogout = document.querySelector("#btn-logout");

const btnCheckout = document.querySelector("#btn-checkout");
const btnGoLogin = document.querySelector("#btn-go-login");
const checkoutMessage = document.querySelector("#checkout-message");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutItems = document.querySelector("#checkout-items");
const checkoutTotal = document.querySelector("#checkout-total");
const recipientInput = document.querySelector("#recipient-name");
const addressInput = document.querySelector("#delivery-address");
const btnBack = document.querySelector("#btn-back");

const historyList = document.querySelector("#history-list");
const storageMessage = document.querySelector("#storage-message");

//Хранение: localStorage + JSON

//Записывает данные в localStorage как JSON-строку. true - успех, false - ошибка
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

//Читает данные. Возвращает { status: "empty" | "ok" | "broken", value }
function readFromStorage(key) {
  let text;
  try {
    text = localStorage.getItem(key);
  } catch (error) {
    return { status: "broken", value: null };
  }

  if (text === null) {
    return { status: "empty", value: null }; //записи ещё нет
  }

  try {
    return { status: "ok", value: JSON.parse(text) };
  } catch (error) {
    return { status: "broken", value: null }; //испорченный JSON
  }
}

//Проверки данных

function isValidProfile(value) {
  return value !== null && typeof value === "object" &&
    typeof value.name === "string" && typeof value.email === "string";
}

//Позиция корзины: ID есть в каталоге, количество — целое положительное число
function isValidCartPosition(position) {
  return position !== null && typeof position === "object" &&
    Number.isInteger(position.productId) && findGood(position.productId) !== null &&
    Number.isInteger(position.quantity) && position.quantity > 0;
}

function isValidOrder(value) {
  return value !== null && typeof value === "object" &&
    Number.isInteger(value.id) && typeof value.userEmail === "string" &&
    Array.isArray(value.items) && typeof value.total === "number";
}

//Все ли позиции корзины корректны?
function isCartValid() {
  for (let i = 0; i < cart.length; i++) {
    if (!isValidCartPosition(cart[i])) {
      return false;
    }
  }
  return true;
}

//Заново считает итог корзины по исходным ценам каталога
function calculateCartTotal() {
  let total = 0;
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    total += good.price * cart[i].quantity;
  }
  return total;
}

//Следующий id заказа больше всех сохранённых
function getNextOrderId() {
  let maxId = 0;
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].id > maxId) {
      maxId = orders[i].id;
    }
  }
  return maxId + 1;
}

//Заказы текущего профиля, новые сверху
function getUserOrders() {
  const result = [];
  for (let i = 0; i < orders.length; i++) {
    if (profile !== null && orders[i].userEmail === profile.email) {
      result.push(orders[i]);
    }
  }
  result.sort(function (a, b) {
    return b.id - a.id;
  });
  return result;
}

//Загрузка сохранённых данных при запуске

function loadSavedData() {
  const problems = [];

  //Профиль
  const savedProfile = readFromStorage(KEY_PROFILE);
  if (savedProfile.status === "ok" && isValidProfile(savedProfile.value)) {
    profile = savedProfile.value;
  } else if (savedProfile.status !== "empty") {
    problems.push("профиль");
  }

  //Корзина: восстанавливаем только после загрузки каталога (нужна проверка ID); неверные позиции пропускаем
  const savedCart = readFromStorage(KEY_CART);
  if (!catalogLoaded) {
    //каталог не загрузился: корзину не трогаем, чтобы не затереть сохранённое
  } else if (savedCart.status === "ok" && Array.isArray(savedCart.value)) {
    for (let i = 0; i < savedCart.value.length; i++) {
      if (isValidCartPosition(savedCart.value[i])) {
        cart.push({ productId: savedCart.value[i].productId, quantity: savedCart.value[i].quantity });
      } else {
        problems.push("позиция корзины");
      }
    }
  } else if (savedCart.status !== "empty") {
    problems.push("корзина");
  }

  //Заказы: при любой проблеме запрещаем перезапись, чтобы не уничтожить сохранённое
  const savedOrders = readFromStorage(KEY_ORDERS);
  if (savedOrders.status === "ok" && Array.isArray(savedOrders.value)) {
    for (let i = 0; i < savedOrders.value.length; i++) {
      if (isValidOrder(savedOrders.value[i])) {
        orders.push(savedOrders.value[i]);
      } else {
        ordersBroken = true;
      }
    }
  } else if (savedOrders.status !== "empty") {
    ordersBroken = true;
  }
  if (ordersBroken) {
    problems.push("история заказов");
  }

  //Банк: пустая запись допустима (счета создаются при первом входе), повреждённую не перезаписываем
  const savedBank = readFromStorage(KEY_BANK);
  if (savedBank.status === "ok" && isValidBank(savedBank.value)) {
    bank = savedBank.value;
  } else if (savedBank.status !== "empty") {
    bankBroken = true;
    problems.push("банковские счета");
  }

  if (problems.length > 0) {
    let text = "Часть сохранённых данных повреждена (" + problems.join(", ") + ").";
    if (ordersBroken) {
      text += " Сохранённые заказы не изменены; новые заказы временно отключены.";
    }
    if (bankBroken) {
      text += " Банковское состояние не изменено; банковские операции отключены.";
    }
    setMessage(storageMessage, text, true);
  }
}

//Сохраняет корзину после операции; при ошибке показывает сообщение
function persistCart() {
  if (!catalogLoaded) {
    return; //без каталога корзину не сохраняем
  }
  if (!saveToStorage(KEY_CART, cart)) {
    setMessage(cartMessage, "Не удалось сохранить корзину в браузере.", true);
  }
}

//Разделы страницы

const sections = { catalog: sectionCatalog, cart: sectionCart, account: sectionAccount, bank: sectionBank, history: sectionHistory };
const navButtons = { catalog: navCatalog, cart: navCart, account: navAccount, bank: navBank, history: navHistory };

//Показывает один раздел, остальные скрывает. Корзина и данные при этом не трогаются
function showSection(name) {
  if (name === "history" && !isLoggedIn) {
    name = "account"; //история доступна только после входа
  }

  for (const key in sections) {
    sections[key].hidden = key !== name;
    navButtons[key].classList.toggle("active", key === name);
  }
}

//Личный кабинет

function refreshAccount() {
  guestBox.hidden = isLoggedIn;
  userBox.hidden = !isLoggedIn;
  navHistory.hidden = !isLoggedIn;

  if (isLoggedIn) {
    const count = getUserOrders().length; //счётчик считается по массиву orders
    userInfo.textContent = "Имя: " + profile.name + "\nEmail: " + profile.email;
    userOrdersCount.textContent = count === 0 ? "У вас пока нет заказов" : "Оформлено заказов: " + count;
  }

  renderHistory();
  refreshBank();
}

function handleRegister(event) {
  event.preventDefault(); //страница не перезагружается

  if (profile !== null) {
    setMessage(registerMessage, "Профиль уже создан. Профиль не перезаписан: выполните вход.", true);
    return;
  }

  const name = regNameInput.value.trim();
  const email = regEmailInput.value.trim().toLowerCase();

  if (name.length < 2) {
    setMessage(registerMessage, "Имя должно содержать не менее 2 символов.", true);
    return;
  }

  if (email === "" || !regEmailInput.checkValidity()) {
    setMessage(registerMessage, "Введите email в правильном формате, например student@example.com.", true);
    return;
  }

  const newProfile = { name: name, email: email };
  if (!saveToStorage(KEY_PROFILE, newProfile)) {
    setMessage(registerMessage, "Не удалось сохранить профиль в браузере.", true);
    return;
  }

  profile = newProfile;
  isLoggedIn = true; //после регистрации сразу открываем кабинет
  prepareBank();
  regNameInput.value = "";
  regEmailInput.value = "";
  setMessage(registerMessage, "", false);
  refreshAccount();
  showSection("account");
}

// Декодирует payload из JWT-токена Google с поддержкой кириллицы
function parseJwt(token) {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      })
      .join("")
  );
  return JSON.parse(jsonPayload);
}

// Колбэк при успешном выборе аккаунта Google
function handleGoogleCredentialResponse(response) {
  try {
    const payload = parseJwt(response.credential);
    const email = (payload.email || "").trim().toLowerCase();
    const name = (payload.name || email.split("@")[0] || "Пользователь").trim();

    if (email === "") {
      setMessage(googleMessage, "Google не передал email.", true);
      return;
    }

    // Если профиль в localStorage уже есть, но с другим email — защищаем от перезаписи (как в твоём handleRegister)
    if (profile !== null && profile.email !== email) {
      setMessage(
        googleMessage,
        "Профиль уже создан (" + profile.email + "). Профиль не перезаписан.",
        true
      );
      return;
    }

    // Если профиля ещё нет — регистрируем и сохраняем в localStorage
    if (profile === null) {
      const newProfile = { name: name, email: email };
      if (!saveToStorage(KEY_PROFILE, newProfile)) {
        setMessage(googleMessage, "Не удалось сохранить профиль в браузере.", true);
        return;
      }
      profile = newProfile;
    }

    isLoggedIn = true;
    prepareBank();
    setMessage(googleMessage, "", false);
    setMessage(registerMessage, "", false);
    setMessage(loginMessage, "", false);
    refreshAccount();
    showSection("account");
  } catch (error) {
    console.error("Ошибка Google авторизации:", error);
    setMessage(googleMessage, "Не удалось обработать ответ от Google.", true);
  }
}

// Инициализация кнопки Google Identity Services
let googleAuthInitialized = false;

// Отрисовка кнопки Google
function initGoogleAuth() {
  if (googleAuthInitialized) {
    return;
  }

  const container = document.querySelector("#google-btn-container");
  if (!container) {
    return;
  }

  // Если библиотека Google ещё не догрузилась — ждём 200 мс и пробуем снова
  if (typeof google === "undefined" || !google.accounts || !google.accounts.id) {
    setTimeout(initGoogleAuth, 200);
    return;
  }

  googleAuthInitialized = true;

  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredentialResponse
  });

  google.accounts.id.renderButton(container, {
    theme: "filled_black",
    size: "large",
    text: "signup_with",
    shape: "pill",
    locale: "ru"
  });
}

function handleLogin(event) {
  event.preventDefault();

  const email = loginEmailInput.value.trim().toLowerCase();

  if (profile === null || email === "" || email !== profile.email) {
    setMessage(loginMessage, "Профиль не найден", true);
    return;
  }

  isLoggedIn = true;
  prepareBank();
  loginEmailInput.value = "";
  setMessage(loginMessage, "", false);
  setMessage(registerMessage, "", false);
  refreshAccount();
  showSection("account");
}

function logout() {
  isLoggedIn = false;
  closeCheckout();
  clearBankMessages();
  setMessage(checkoutMessage, "", false);
  btnGoLogin.hidden = true;
  refreshAccount(); //скрывает кабинет и историю
  showSection("account");
}

//Оформление заказа

function setCheckoutMessage(text, isError, showLoginButton) {
  setMessage(checkoutMessage, text, isError);
  btnGoLogin.hidden = !showLoginButton;
}

//Список позиций и предварительный итог в форме
function refreshCheckoutSummary() {
  let text = "";
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    text += good.name + " × " + cart[i].quantity + " по " + formatPrice(good.price) +
      " = " + formatPrice(good.price * cart[i].quantity) + "\n";
  }
  checkoutItems.textContent = text;
  checkoutTotal.textContent = "Предварительный итог: " + formatPrice(calculateCartTotal());
}

//Если форма открыта, а корзину изменили, то обновляем состав. пустая корзина закрывает форму
function refreshCheckoutIfOpen() {
  if (checkoutForm.hidden) {
    return;
  }
  if (cart.length === 0) {
    closeCheckout();
  } else {
    refreshCheckoutSummary();
  }
}

function closeCheckout() {
  checkoutForm.hidden = true;
}

function openCheckout() {
  setCheckoutMessage("", false, false);

  if (cart.length === 0) {
    closeCheckout();
    setCheckoutMessage("Добавьте товары в корзину", true, false);
    return;
  }

  if (!isLoggedIn) {
    closeCheckout();
    setCheckoutMessage("Для оформления заказа выполните учебный вход.", true, true);
    return;
  }

  if (ordersBroken) {
    closeCheckout();
    setCheckoutMessage("История заказов повреждена: оформление отключено, чтобы не потерять данные.", true, false);
    return;
  }

  if (recipientInput.value.trim() === "") {
    recipientInput.value = profile.name; //имя берём из профиля
  }
  refreshCheckoutSummary();
  checkoutForm.hidden = false;
}

//Выбранный способ оплаты или null
function getSelectedPayment() {
  const checked = document.querySelector('input[name="payment"]:checked');
  return checked === null ? null : checked.value;
}

function clearCheckoutFields() {
  recipientInput.value = "";
  addressInput.value = "";
  const checked = document.querySelector('input[name="payment"]:checked');
  if (checked !== null) {
    checked.checked = false;
  }
}

function handleCheckoutSubmit(event) {
  event.preventDefault(); //страница не перезагружается ни при ошибке, ни при успехе

  //Состояние входа, заказов и корзины
  if (!isLoggedIn) {
    setCheckoutMessage("Для оформления заказа выполните учебный вход.", true, true);
    return;
  }
  if (ordersBroken) {
    setCheckoutMessage("История заказов повреждена: оформление отключено, чтобы не потерять данные.", true, false);
    return;
  }
  if (cart.length === 0) {
    setCheckoutMessage("Добавьте товары в корзину", true, false);
    return;
  }
  if (!isCartValid()) {
    setCheckoutMessage("В корзине есть неверная позиция (ID не найден или количество не целое положительное).", true, false);
    return;
  }

  //Поля формы
  const recipient = recipientInput.value.trim();
  const address = addressInput.value.trim();
  const payment = getSelectedPayment();

  if (recipient.length < 2) {
    setCheckoutMessage("Имя получателя: не менее 2 символов.", true, false);
    return;
  }
  if (address.length < 5) {
    setCheckoutMessage("Адрес доставки: не менее 5 символов.", true, false);
    return;
  }
  if (payment === null || !PAYMENT_METHODS.includes(payment)) {
    setCheckoutMessage("Выберите способ оплаты: Debit или Credit.", true, false);
    return;
  }

  //Фиксируем позиции заказа по ценам каталога на момент оформления
  const items = [];
  for (let i = 0; i < cart.length; i++) {
    const good = findGood(cart[i].productId);
    items.push({ productId: good.id, name: good.name, price: good.price, quantity: cart[i].quantity });
  }
  const order = {
    id: getNextOrderId(),
    createdAt: new Date().toISOString(),
    userEmail: profile.email,
    items: items,
    total: calculateCartTotal(),
    paymentMethod: payment,
    status: ORDER_STATUS
  };

  //Сначала сохраняем историю, и только после успеха очищаем корзину
  const newOrders = orders.concat([order]);
  if (!saveToStorage(KEY_ORDERS, newOrders)) {
    setCheckoutMessage("Не удалось сохранить заказ. Корзина не очищена.", true, false);
    return;
  }
  orders = newOrders;

  cart.length = 0;
  const cartSaved = saveToStorage(KEY_CART, cart);

  clearCheckoutFields();
  closeCheckout();
  setMessage(cartMessage, cartSaved ? "" : "Не удалось сохранить пустую корзину в браузере.", !cartSaved);
  refreshCart();
  refreshAccount();
  setCheckoutMessage("Заказ №" + order.id + " на " + formatPrice(order.total) +
    ". Учебный заказ создан. Оплата не выполнялась.", false, false);
}

//История заказов

function renderHistory() {
  historyList.textContent = "";

  if (!isLoggedIn) {
    return;//гость историю не видит
  }

  const userOrders = getUserOrders();
  if (userOrders.length === 0) {
    historyList.textContent = "Заказов пока нет";
    return;
  }

  for (let i = 0; i < userOrders.length; i++) {
    const order = userOrders[i];
    const date = new Date(order.createdAt);
    const dateText = Number.isNaN(date.getTime()) ? String(order.createdAt) : date.toLocaleString("ru-RU");

    let text = "Заказ №" + order.id + "\nДата: " + dateText + "\nТовары:\n";
    for (let j = 0; j < order.items.length; j++) {
      const item = order.items[j];
      text += "• " + item.name + " × " + item.quantity + " по " + formatPrice(item.price) + "\n";
    }
    text += "Итого: " + formatPrice(order.total) + "\nОплата: " + order.paymentMethod + "\nСтатус: " + getOrderStatus(order);

    const block = document.createElement("div"); //новый элемент для каждого заказа
    block.className = "order";
    block.textContent = text;

    //v4.0: кнопка оплаты только у неоплаченного заказа
    if (!bankBroken && !isOrderPaid(order.id)) {
      const payButton = document.createElement("button");
      payButton.type = "button";
      payButton.textContent = "Оплатить";
      payButton.addEventListener("click", function () {
        payOrder(order.id);
      });
      block.appendChild(payButton);
    }
    historyList.appendChild(block);
  }
}

//Обработчики v3.0

navCatalog.addEventListener("click", function () {
  showSection("catalog");
});

navCart.addEventListener("click", function () {
  showSection("cart");
});

navAccount.addEventListener("click", function () {
  showSection("account");
});

navHistory.addEventListener("click", function () {
  showSection("history");
});

registerForm.addEventListener("submit", handleRegister);
loginForm.addEventListener("submit", handleLogin);
btnLogout.addEventListener("click", logout);

btnCheckout.addEventListener("click", openCheckout);
checkoutForm.addEventListener("submit", handleCheckoutSubmit);

btnBack.addEventListener("click", function () {
  closeCheckout();
  setCheckoutMessage("", false, false);
});

btnGoLogin.addEventListener("click", function () {
  showSection("account");
});

//v4.0: Банк (Debit / Credit) и оплата заказов

const KEY_BANK = "os_bank";
const START_DEBIT = 10000;
const CREDIT_LIMIT = 30000;
const INTEREST_PERCENT = 10;
const TRANSACTION_TYPES = ["TOP_UP", "CREDIT_TO_DEBIT", "DEBIT_TO_CREDIT", "PAYMENT_DEBIT", "PAYMENT_CREDIT"];

//Банковское состояние: { userEmail, debitBalance, creditLimit, creditDebt, transactions }
let bank = null;//null - счетов ещё нет (создаются при первом входе)
let bankBroken = false;//true - сохранённое состояние повреждено или чужое. счета не трогаем

//Элементы страницы
const bankGuestNote = document.querySelector("#bank-guest-note");
const btnBankLogin = document.querySelector("#btn-bank-login");
const debitBalanceLabel = document.querySelector("#debit-balance");
const creditInfo = document.querySelector("#credit-info");
const bankOrders = document.querySelector("#bank-orders");
const bankHistory = document.querySelector("#bank-history");
const historyMessage = document.querySelector("#history-message");

const topupForm = document.querySelector("#topup-form");
const topupInput = document.querySelector("#topup-amount");
const topupMessage = document.querySelector("#topup-message");
const borrowForm = document.querySelector("#borrow-form");
const borrowInput = document.querySelector("#borrow-amount");
const borrowMessage = document.querySelector("#borrow-message");
const repayForm = document.querySelector("#repay-form");
const repayInput = document.querySelector("#repay-amount");
const repayMessage = document.querySelector("#repay-message");

//Проверки сохранённых данных

function isValidTransaction(tx) {
  return tx !== null && typeof tx === "object" &&
    Number.isInteger(tx.id) && tx.id > 0 && typeof tx.createdAt === "string" &&
    TRANSACTION_TYPES.includes(tx.type) &&
    Number.isSafeInteger(tx.amount) && tx.amount > 0 &&
    Number.isSafeInteger(tx.interest) && tx.interest >= 0 &&
    (tx.orderId === null || Number.isInteger(tx.orderId)) &&
    Number.isSafeInteger(tx.debitAfter) && tx.debitAfter >= 0 &&
    Number.isSafeInteger(tx.debtAfter) && tx.debtAfter >= 0;
}

//Целостность: Debit >= 0, 0 <= долг <= лимит
function isValidBank(value) {
  if (value === null || typeof value !== "object" || typeof value.userEmail !== "string") {
    return false;
  }
  if (!Number.isSafeInteger(value.debitBalance) || value.debitBalance < 0) {
    return false;
  }
  if (!Number.isSafeInteger(value.creditLimit) || value.creditLimit <= 0) {
    return false;
  }
  if (!Number.isSafeInteger(value.creditDebt) || value.creditDebt < 0 || value.creditDebt > value.creditLimit) {
    return false;
  }
  if (!Array.isArray(value.transactions)) {
    return false;
  }
  for (let i = 0; i < value.transactions.length; i++) {
    if (!isValidTransaction(value.transactions[i])) {
      return false;
    }
  }
  return true;
}

//Расчёты

//Читает сумму из поля: только целое положительное число рублей в противном случае null
function readAmount(text) {
  const clean = text.trim();
  if (!/^[1-9][0-9]*$/.test(clean)) {
    return null; //пусто, 0, минус, дробь, буквы, Infinity, 1e3
  }
  const number = Number(clean);
  return Number.isSafeInteger(number) ? number : null;
}

//Проценты за использование кредита: 10% от суммы, округление до рубля
function calculateInterest(amount) {
  return Math.round(amount * INTEREST_PERCENT / 100);
}

//Доступный кредит всегда вычисляется, отдельно не хранится
function getAvailableCredit(state) {
  return state.creditLimit - state.creditDebt;
}

function getNextTransactionId(state) {
  let maxId = 0;
  for (let i = 0; i < state.transactions.length; i++) {
    if (state.transactions[i].id > maxId) {
      maxId = state.transactions[i].id;
    }
  }
  return maxId + 1;
}

//Собирает новое состояние (старое не меняется, пока оно не сохранено)
function buildBank(debit, debt, type, amount, interest, orderId) {
  const transaction = {
    id: getNextTransactionId(bank),
    createdAt: new Date().toISOString(),
    type: type,
    amount: amount,
    interest: interest,
    orderId: orderId,
    debitAfter: debit,
    debtAfter: debt
  };
  return {
    userEmail: bank.userEmail,
    debitBalance: debit,
    creditLimit: bank.creditLimit,
    creditDebt: debt,
    transactions: bank.transactions.concat([transaction])
  };
}

//Счета, вход и сообщения

//Сообщение рядом с формой. showLogin показывает кнопку «Перейти ко входу»
function makeReporter(element) {
  return function (text, isError, showLogin) {
    setMessage(element, text, isError);
    btnBankLogin.hidden = !showLogin;
  };
}

function clearBankMessages() {
  setMessage(topupMessage, "", false);
  setMessage(borrowMessage, "", false);
  setMessage(repayMessage, "", false);
  setMessage(historyMessage, "", false);
  btnBankLogin.hidden = true;
}

//Общая проверка перед любой банковской операцией это проверка входа, целостности данных, владелец счетов
function canUseBank(report) {
  if (!isLoggedIn || profile === null) {
    report("Для банковских операций выполните учебный вход.", true, true);
    return false;
  }
  if (bankBroken) {
    report("Банковские данные повреждены: операции отключены, чтобы не потерять счета.", true, false);
    return false;
  }
  if (bank === null || bank.userEmail !== profile.email) {
    report("Банковские счета недоступны для этого профиля.", true, false);
    return false;
  }
  return true;
}

//При учебном входе создаём стартовое состояние один раз, иначе оставляем сохранённое
function prepareBank() {
  clearBankMessages();
  if (bankBroken) {
    return;
  }
  if (bank !== null) {
    if (bank.userEmail !== profile.email) {
      bankBroken = true;
      setMessage(storageMessage, "Банковские счета принадлежат другому email. Они не изменены; банковские операции отключены.", true);
    }
    return;
  }

  const startBank = {
    userEmail: profile.email,
    debitBalance: START_DEBIT,
    creditLimit: CREDIT_LIMIT,
    creditDebt: 0,
    transactions: []
  };
  if (!saveToStorage(KEY_BANK, startBank)) {
    setMessage(storageMessage, "Не удалось создать банковские счета в браузере.", true);
    return;
  }
  bank = startBank;
}

//Сохраняет новое состояние одной записью. Возвращает "" при успехе или текст ошибки
//Память обновляется только после успешной записи
function commitBank(newBank) {
  if (!isValidBank(newBank)) {
    return "Операция нарушает ограничения счетов. Счета не изменены.";
  }
  if (!saveToStorage(KEY_BANK, newBank)) {
    return "Не удалось сохранить банковское состояние. Счета не изменены.";
  }
  bank = newBank;
  return "";
}

function finishBankOperation(report, newBank, okText, input) {
  const error = commitBank(newBank);
  if (error !== "") {
    report(error, true, false);
    return;
  }
  if (input !== null) {
    input.value = "";
  }
  report(okText, false, false);
  refreshBank();
  renderHistory();
}

//Вывод раздела Банк

const TYPE_LABELS = {
  TOP_UP: "пополнение Debit",
  CREDIT_TO_DEBIT: "перевод Credit → Debit",
  DEBIT_TO_CREDIT: "погашение Debit → Credit",
  PAYMENT_DEBIT: "оплата заказа с Debit",
  PAYMENT_CREDIT: "оплата заказа в кредит"
};

function refreshBank() {
  const ready = isLoggedIn && !bankBroken && bank !== null && profile !== null && bank.userEmail === profile.email;

  if (!isLoggedIn) {
    bankGuestNote.textContent = "Для банковских операций выполните учебный вход.";
  } else if (bankBroken) {
    bankGuestNote.textContent = "Банковские данные повреждены: операции отключены.";
  } else if (!ready) {
    bankGuestNote.textContent = "Банковские счета недоступны для этого профиля.";
  }
  bankGuestNote.hidden = ready;

  if (!ready) {
    debitBalanceLabel.textContent = "Баланс: —";
    creditInfo.textContent = "Кредитный лимит: —\nЗадолженность: —\nДоступный кредит: —";
    bankOrders.textContent = "";
    bankHistory.textContent = "";
    return;
  }

  debitBalanceLabel.textContent = "Баланс: " + formatPrice(bank.debitBalance);
  creditInfo.textContent = "Кредитный лимит: " + formatPrice(bank.creditLimit) +
    "\nЗадолженность: " + formatPrice(bank.creditDebt) +
    "\nДоступный кредит: " + formatPrice(getAvailableCredit(bank));

  const userOrders = getUserOrders().reverse();//по возрастанию номера
  let ordersText = "";
  for (let i = 0; i < userOrders.length; i++) {
    ordersText += (i > 0 ? " • " : "") + "№" + userOrders[i].id + " " + getOrderStatus(userOrders[i]);
  }
  bankOrders.textContent = userOrders.length === 0 ? "Заказов пока нет" : ordersText;

  if (bank.transactions.length === 0) {
    bankHistory.textContent = "Операций пока нет";
    return;
  }
  let text = "";
  for (let i = bank.transactions.length - 1; i >= 0; i--) { //от новых к старым
    const tx = bank.transactions[i];
    const date = new Date(tx.createdAt);
    const dateText = Number.isNaN(date.getTime()) ? tx.createdAt : date.toLocaleString("ru-RU");
    text += "№" + tx.id + " • " + tx.type + " (" + TYPE_LABELS[tx.type] + ") • " + formatPrice(tx.amount) +
      " • проценты " + formatPrice(tx.interest) +
      (tx.orderId === null ? "" : " • заказ №" + tx.orderId) +
      " • Debit после: " + formatPrice(tx.debitAfter) + " • долг после: " + formatPrice(tx.debtAfter) +
      " • " + dateText + "\n";
  }
  bankHistory.textContent = text;
}

//Операции со счетами

//Пополнение Debit
function handleTopUp(event) {
  event.preventDefault();
  clearBankMessages(); //убираем прежние сообщения
  const report = makeReporter(topupMessage);
  if (!canUseBank(report)) {
    return;
  }

  const amount = readAmount(topupInput.value);
  if (amount === null) {
    report("Введите целое положительное число рублей, например 500 или 2500.", true, false);
    return;
  }
  const newDebit = bank.debitBalance + amount;
  if (!Number.isSafeInteger(newDebit)) {
    report("Слишком большая сумма.", true, false);
    return;
  }

  const newBank = buildBank(newDebit, bank.creditDebt, "TOP_UP", amount, 0, null);
  finishBankOperation(report, newBank, "Debit пополнен на " + formatPrice(amount) + ".", topupInput);
}

//Перевод Credit в Debit. используем кредит, долг растёт на сумму + проценты
function handleBorrow(event) {
  event.preventDefault();
  clearBankMessages(); //убираем прежние сообщения
  const report = makeReporter(borrowMessage);
  if (!canUseBank(report)) {
    return;
  }

  const amount = readAmount(borrowInput.value);
  if (amount === null) {
    report("Введите целое положительное число рублей, например 500 или 2500.", true, false);
    return;
  }
  const interest = calculateInterest(amount);
  const growth = amount + interest;
  const available = getAvailableCredit(bank);
  if (growth > available) {
    report("Недостаточно доступного кредита: нужно " + formatPrice(growth) + " (сумма " + formatPrice(amount) +
      " + проценты " + formatPrice(interest) + "), доступно " + formatPrice(available) + ".", true, false);
    return;
  }
  const newDebit = bank.debitBalance + amount;
  if (!Number.isSafeInteger(newDebit)) {
    report("Слишком большая сумма.", true, false);
    return;
  }

  const newBank = buildBank(newDebit, bank.creditDebt + growth, "CREDIT_TO_DEBIT", amount, interest, null);
  finishBankOperation(report, newBank, "Переведено на Debit " + formatPrice(amount) +
    ". Проценты: " + formatPrice(interest) + ".", borrowInput);
}

//Перевод Debit -> Credit: погашение долга, новые проценты не начисляются
function handleRepay(event) {
  event.preventDefault();
  clearBankMessages(); //убираем прежние сообщения
  const report = makeReporter(repayMessage);
  if (!canUseBank(report)) {
    return;
  }

  if (bank.creditDebt === 0) {
    report("Долга нет: погашение недоступно.", true, false);
    return;
  }
  const amount = readAmount(repayInput.value);
  if (amount === null) {
    report("Введите целое положительное число рублей, например 500 или 2500.", true, false);
    return;
  }
  if (amount > bank.creditDebt) {
    report("Сумма больше долга: долг " + formatPrice(bank.creditDebt) + ".", true, false);
    return;
  }
  if (amount > bank.debitBalance) {
    report("Недостаточно средств на Debit: на счёте " + formatPrice(bank.debitBalance) + ".", true, false);
    return;
  }

  const newBank = buildBank(bank.debitBalance - amount, bank.creditDebt - amount, "DEBIT_TO_CREDIT", amount, 0, null);
  finishBankOperation(report, newBank, "Долг погашен на " + formatPrice(amount) + ".", repayInput);
}

//Оплата заказов

function findOrderById(orderId) {
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].id === orderId) {
      return orders[i];
    }
  }
  return null;
}

//Заказ оплачен, только если в банковской истории есть успешная операция оплаты с его orderId
function isOrderPaid(orderId) {
  if (bank === null) {
    return false;
  }
  for (let i = 0; i < bank.transactions.length; i++) {
    const tx = bank.transactions[i];
    if ((tx.type === "PAYMENT_DEBIT" || tx.type === "PAYMENT_CREDIT") && tx.orderId === orderId) {
      return true;
    }
  }
  return false;
}

//Статус вычисляется по банковской истории и нигде отдельно не хранится
function getOrderStatus(order) {
  if (bankBroken) {
    return "статус оплаты неизвестен";
  }
  return isOrderPaid(order.id) ? "DEMO_PAID" : ORDER_STATUS;
}

//Сумма заказа по сохранённым позициям
function calculateOrderItemsTotal(order) {
  let total = 0;
  for (let i = 0; i < order.items.length; i++) {
    total += order.items[i].price * order.items[i].quantity;
  }
  return total;
}

function payOrder(orderId) {
  clearBankMessages(); //убираем прежние сообщения
  const report = makeReporter(historyMessage);
  if (!canUseBank(report)) {
    return;
  }

  const order = findOrderById(orderId);
  if (order === null || order.userEmail !== profile.email) {
    report("Заказ не найден или принадлежит другому профилю.", true, false);
    return;
  }
  if (isOrderPaid(order.id)) {
    report("Заказ №" + order.id + " уже оплачен. Повторная оплата невозможна.", true, false);
    return;
  }
  if (!PAYMENT_METHODS.includes(order.paymentMethod)) {
    report("У заказа №" + order.id + " недопустимый способ оплаты.", true, false);
    return;
  }

  //Сумма берётся из сохранённого заказа, а не из текста на экране
  const total = order.total;
  if (!Number.isSafeInteger(total) || total <= 0 || total !== calculateOrderItemsTotal(order)) {
    report("Сумма заказа №" + order.id + " повреждена. Оплата отклонена.", true, false);
    return;
  }

  let newBank;
  if (order.paymentMethod === "Debit") {
    if (total > bank.debitBalance) {
      report("Недостаточно средств на Debit: нужно " + formatPrice(total) + ", на счёте " +
        formatPrice(bank.debitBalance) + ". Заказ остаётся " + ORDER_STATUS + ".", true, false);
      return;
    }
    newBank = buildBank(bank.debitBalance - total, bank.creditDebt, "PAYMENT_DEBIT", total, 0, order.id);
  } else {
    const interest = calculateInterest(total);
    const growth = total + interest;
    const available = getAvailableCredit(bank);
    if (growth > available) {
      report("Недостаточно доступного кредита: нужно " + formatPrice(growth) + " (сумма " + formatPrice(total) +
        " + проценты " + formatPrice(interest) + "), доступно " + formatPrice(available) + ". Заказ остаётся " +
        ORDER_STATUS + ".", true, false);
      return;
    }
    newBank = buildBank(bank.debitBalance, bank.creditDebt + growth, "PAYMENT_CREDIT", total, interest, order.id);
  }

  finishBankOperation(report, newBank, "Учебная оплата выполнена: заказ №" + order.id + ".", null);
}

//Обработчики банка

navBank.addEventListener("click", function () {
  showSection("bank");
});

btnBankLogin.addEventListener("click", function () {
  showSection("account");
});

topupForm.addEventListener("submit", handleTopUp);
borrowForm.addEventListener("submit", handleBorrow);
repayForm.addEventListener("submit", handleRepay);

//Первый вывод при открытии страницы сначала грузим каталог, потом восстанавливаем данные
async function startApp() {
  catalogLoaded = await loadProducts();
  loadSavedData();
  if (catalogLoaded) {
    refreshCatalog();
  }
  refreshCart();
  refreshAccount();
  initGoogleAuth();
  showSection("catalog");
}

startApp();
