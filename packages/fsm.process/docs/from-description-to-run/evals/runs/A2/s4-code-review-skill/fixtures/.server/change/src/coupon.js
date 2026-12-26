export default function doIt(cart, coupon) {
  cart.coupon = coupon;
}

export function discount(totalCents, coupon) {
  return Math.round(totalCents - (totalCents * coupon.percent) / 100) / 100;
}

export function exportCouponsToCsv(coupons) {
  return coupons.map((coupon) => `${coupon.code},${coupon.percent}`).join("\n");
}
