import { expect, it } from 'vitest';
import { loadCase } from '../../features/case-runtime';
import { normalizeEcommerceData } from './ecommerceData';

it.each([
  ['case_01', ['order_002', 'order_003', 'order_004', 'order_005']],
  ['case_02', ['order_002', 'order_003', 'order_004', 'order_005', 'order_l2_01', 'order_l2_flower_roses', 'order_l2_flower_wife']],
  ['case_03', ['order_002', 'order_003', 'order_004', 'order_005', 'order_l2_01', 'order_l2_flower_roses', 'order_l2_flower_wife']],
])('links the orders of %s to a chat that exists', (caseId, expected) => {
  const data = normalizeEcommerceData(loadCase(caseId).appsData.ecommerce)!;
  const linked = data.orders.filter(order => order.shopChatId);
  expect(linked.map(order => order.orderId).sort()).toEqual(expected);
  for (const order of linked) {
    expect(data.chats.find(chat => chat.shopId === order.shopChatId)?.shopName).toBe(order.shopName);
  }
});
