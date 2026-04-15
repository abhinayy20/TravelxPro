// main.js — handles rendering, filters, and page interactions
document.addEventListener('DOMContentLoaded', init);

function init(){
  setupNav();
  if(document.querySelector('.featured-container')) renderFeatured();
  if(document.getElementById('packages-grid')) renderPackagesPage();
  if(document.getElementById('package-details')) renderPackageDetails();
  if(document.getElementById('contact-form')) setupContactForm();
  if(document.getElementById('home-search')) setupHomeSearch();
}

function setupNav(){
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if(toggle){
    toggle.addEventListener('click', ()=> links.classList.toggle('open'));
  }
}

function createCard(pkg){
  const card = document.createElement('div');
  card.className = 'card package-card';
  card.innerHTML = `
    <a href="package-details.html?id=${pkg.id}"><img src="${pkg.images[0]}" alt="${pkg.title}"></a>
    <div class="card-content">
      <h3>${pkg.title}</h3>
      <p class="muted">${pkg.location} • ${pkg.duration} days</p>
      <p class="price">$${pkg.price}</p>
      <a class="btn" href="package-details.html?id=${pkg.id}">View Details</a>
    </div>
  `;
  return card;
}

function renderFeatured(){
  const container = document.querySelector('.featured-container');
  container.innerHTML = '';
  const featured = packagesData.filter(p => p.featured).slice(0,3);
  featured.forEach(p => container.appendChild(createCard(p)));
}

function setupHomeSearch(){
  const form = document.getElementById('home-search');
  if(!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = document.getElementById('search-destination').value.trim();
    if(!q) { window.location.href = 'packages.html'; return; }
    window.location.href = 'packages.html?search='+encodeURIComponent(q);
  });
}

function renderPackagesPage(){
  const grid = document.getElementById('packages-grid');
  const loc = document.getElementById('filter-location');
  const dur = document.getElementById('filter-duration');
  const price = document.getElementById('filter-price');

  // populate location filter
  const locations = [...new Set(packagesData.map(p=>p.location))];
  locations.forEach(l => { const o = document.createElement('option'); o.value = l; o.textContent = l; loc.appendChild(o); });

  function applyFilters(){
    const lv = loc.value;
    const dv = dur.value;
    const pv = price.value;
    const params = new URLSearchParams(window.location.search);
    const search = params.get('search');

    let items = packagesData.slice();
    if(search){ items = items.filter(p => p.title.toLowerCase().includes(search.toLowerCase()) || p.location.toLowerCase().includes(search.toLowerCase())); }
    if(lv && lv !== 'all') items = items.filter(p => p.location === lv);
    if(dv && dv !== 'all'){
      items = items.filter(p => {
        if(dv === '3-5') return p.duration >=3 && p.duration <=5;
        if(dv === '6-9') return p.duration >=6 && p.duration <=9;
        if(dv === '10+') return p.duration >=10;
        return true;
      });
    }
    if(pv && pv !== 'all'){
      items = items.filter(p => {
        if(pv === 'budget') return p.price < 1000;
        if(pv === 'mid') return p.price >=1000 && p.price <=3000;
        if(pv === 'lux') return p.price > 3000;
        return true;
      });
    }

    grid.innerHTML = '';
    if(items.length === 0){ grid.innerHTML = '<p class="muted">No packages match your filters.</p>'; return; }
    items.forEach(p => grid.appendChild(createCard(p)));
  }

  loc.addEventListener('change', applyFilters);
  dur.addEventListener('change', applyFilters);
  price.addEventListener('change', applyFilters);

  applyFilters();
}

function renderPackageDetails(){
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || params.get('pkg');
  const pkg = packagesData.find(p => String(p.id) === String(id));
  if(!pkg){ document.getElementById('package-details').innerHTML = '<p class="muted">Package not found.</p>'; return; }
  document.getElementById('main-image').src = pkg.images[0];
  document.getElementById('pkg-title').textContent = pkg.title;
  document.getElementById('pkg-location').textContent = pkg.location;
  document.getElementById('pkg-price').textContent = '$' + pkg.price;
  const it = document.getElementById('itinerary');
  it.innerHTML = '<h3>Itinerary</h3><ol>' + pkg.itinerary.map(i => `<li>${i}</li>`).join('') + '</ol>';

  const bookBtn = document.getElementById('book-btn');
  bookBtn.addEventListener('click', () => {
    window.location.href = 'contact.html?pkg=' + pkg.id;
  });
}

function setupContactForm(){
  const form = document.getElementById('contact-form');
  if(!form) return;
  const params = new URLSearchParams(window.location.search);
  const pkg = params.get('pkg');
  const pkgField = document.getElementById('contact-package');
  if(pkg && pkgField) pkgField.value = pkg;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const message = document.getElementById('contact-message').value.trim();
    const packageId = document.getElementById('contact-package').value || null;

    const payload = { name, email, message, package: packageId };

    try{
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(resp.ok){
        document.getElementById('contact-success').style.display = 'block';
        form.reset();
        return;
      }
      throw new Error('Network response not ok');
    } catch(err){
      // Fallback: show success locally if API is not available
      console.warn('Contact API not available, fallback used.', err);
      document.getElementById('contact-success').style.display = 'block';
      form.reset();
    }
  });
}
