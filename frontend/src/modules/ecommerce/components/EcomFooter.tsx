import { Link } from "react-router-dom";

export function EcomFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <p className="text-base font-semibold tracking-tight text-neutral-900">VERVE Goods</p>
          <p className="mt-2 text-xs leading-relaxed text-neutral-500">
            Thoughtful gear for work, travel, and home. Free standard shipping on orders over $75.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Shop</p>
          <ul className="mt-3 space-y-2 text-xs text-neutral-600">
            <li><Link to="/ecommerce?category=Electronics" className="hover:text-neutral-900">Electronics</Link></li>
            <li><Link to="/ecommerce?category=Apparel" className="hover:text-neutral-900">Apparel</Link></li>
            <li><Link to="/ecommerce?category=Home+%26+Kitchen" className="hover:text-neutral-900">Home &amp; Kitchen</Link></li>
            <li><Link to="/ecommerce?category=Fitness" className="hover:text-neutral-900">Fitness</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Customer Care</p>
          <ul className="mt-3 space-y-2 text-xs text-neutral-600">
            <li><Link to="/ecommerce/help" className="hover:text-neutral-900">Help Center &amp; FAQs</Link></li>
            <li><Link to="/ecommerce/orders" className="hover:text-neutral-900">Track &amp; Manage Orders</Link></li>
            <li><Link to="/ecommerce/cart" className="hover:text-neutral-900">Shopping Bag</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Company</p>
          <ul className="mt-3 space-y-2 text-xs text-neutral-600">
            <li><Link to="/ecommerce/about" className="hover:text-neutral-900">About &amp; Contact</Link></li>
            <li><Link to="/ecommerce/help" className="hover:text-neutral-900">Shipping &amp; Returns Policy</Link></li>
            <li><Link to="/ecommerce/help" className="hover:text-neutral-900">Privacy &amp; Warranty</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
