import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { HomeScreen } from '../screens/HomeScreen';
import { AdventureScreen } from '../screens/AdventureScreen';
import { InventoryScreen } from '../screens/InventoryScreen';
import { CompanionsScreen } from '../screens/CompanionsScreen';
import { GachaScreen } from '../screens/GachaScreen';
import { ModesScreen } from '../screens/ModesScreen';
import { ShopScreen } from '../screens/ShopScreen';
import { TopUpCheckoutModal } from '../components/TopUpCheckoutModal';
import { GEM_PACKS } from '../data/shop';

describe('React 19 + Zustand v5 full UI render smoke tests', () => {
  it('renders App root shell cleanly', () => {
    const html = renderToString(React.createElement(App));
    expect(html).toContain('phone-frame');
    expect(html).toContain('PHIÊU LƯU NGAY');
    expect(html).not.toContain('Ui, có lỗi nhỏ xảy ra!');
  });

  it('renders every screen and the Simulated Top-Up Checkout modal cleanly', () => {
    const home = renderToString(
      React.createElement(HomeScreen, {
        onOpenQuests: () => {},
        onOpenFirstTopUp: () => {},
      })
    );
    expect(home).toContain('Đồng Cỏ Nắng Mai');

    const adv = renderToString(React.createElement(AdventureScreen));
    expect(adv).toContain('Về Trang chủ');

    const inv = renderToString(React.createElement(InventoryScreen));
    expect(inv).toContain('Trang bị đang mặc');

    const comp = renderToString(React.createElement(CompanionsScreen));
    expect(comp).toContain('Đội hình xuất chiến');

    const gacha = renderToString(React.createElement(GachaScreen));
    expect(gacha).toContain('Rương Trang Bị');

    const modes = renderToString(React.createElement(ModesScreen));
    expect(modes).toContain('Tháp Thử Thách');

    const shop = renderToString(React.createElement(ShopScreen));
    expect(shop).toContain('Mô phỏng');
    expect(shop).toContain('x2 LẦN ĐẦU');

    const checkout = renderToString(
      React.createElement(TopUpCheckoutModal, {
        pack: GEM_PACKS[0],
        onClose: () => {},
      })
    );
    expect(checkout).toContain('Mô phỏng');
    expect(checkout).toContain('CHỌN PHƯƠNG THỨC THANH TOÁN');
  });
});
