import type { CauGiayNode } from './types';
import { CAU_GIAY_NODES } from './cauGiayGraph';

export interface ResolvedPlace {
  node: CauGiayNode;
  shortLabel: string;
  address: string;
}

const NODE_BY_ID = new Map<string, CauGiayNode>(
  CAU_GIAY_NODES.map((node) => [node.id, node]),
);

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function getNodeOrFallback(nodeId: string, fallbackId = 'an_binh'): CauGiayNode {
  return NODE_BY_ID.get(nodeId) ?? NODE_BY_ID.get(fallbackId) ?? CAU_GIAY_NODES[0];
}

interface PlaceMatcher {
  nodeId: string;
  shortLabel: string;
  address: string;
  patterns: readonly string[];
}

const PLACE_MATCHERS: ReadonlyArray<PlaceMatcher> = [
  {
    nodeId: 'xt_md',
    shortLabel: 'Lẩu Nấm Ngõ Nhỏ',
    address: 'Ngõ đầu Hồ Tùng Mậu, Mai Dịch, Cầu Giấy',
    patterns: ['lau nam ngo nho'],
  },
  {
    nodeId: 'iph_241',
    shortLabel: 'Indochina Plaza · 241 Xuân Thủy',
    address: 'Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy',
    patterns: ['indochina plaza', 'indochina', '241 xuan thuy', 'iph'],
  },
  {
    nodeId: 'an_binh',
    shortLabel: 'Chung cư An Bình',
    address: '18 ngõ 68 Trung Kính, Cầu Giấy',
    patterns: ['nha rieng', 'chung cu an binh', 'an binh', 'ngo 68 trung kinh'],
  },
  {
    nodeId: 'dt_minhan',
    shortLabel: 'Technosoft · 28 Duy Tân',
    address: 'Tòa Minh An, 28 Duy Tân, Cầu Giấy',
    patterns: ['technosoft', 'toa minh an', '28 duy tan', 'california fitness', 'duy tan'],
  },
  {
    nodeId: 'nk_45',
    shortLabel: '45 Nguyễn Khang',
    address: '45 Nguyễn Khang, Yên Hòa, Cầu Giấy',
    patterns: ['khach san sao mai', 'sao mai', '45 nguyen khang', 'goc pho', 'nguyen khang'],
  },
  {
    nodeId: 'com_nieu',
    shortLabel: 'Cơm Niêu Phố Cổ',
    address: 'Cầu Yên Hòa, Nguyễn Khang, Cầu Giấy',
    patterns: ['com nieu pho co', 'com nieu'],
  },
  {
    nodeId: 'keangnam',
    shortLabel: 'Keangnam Landmark 72',
    address: 'Phạm Hùng, Mễ Trì, giáp Cầu Giấy',
    patterns: ['keangnam', 'landmark 72', 'me tri'],
  },
  {
    nodeId: 'sieu_thi',
    shortLabel: 'Siêu thị · Trần Duy Hưng',
    address: '222 Trần Duy Hưng, Cầu Giấy',
    patterns: ['sieu thi', 'big c', 'go! thang long', 'tran duy hung'],
  },
  {
    nodeId: 'san_bong',
    shortLabel: 'Sân bóng Trung Kính',
    address: 'Mạc Thái Tông - Trung Kính, Cầu Giấy',
    patterns: ['san bong'],
  },
  {
    nodeId: 'vph_giat',
    shortLabel: 'Tiệm giặt là Vũ Phạm Hàm',
    address: '62 Vũ Phạm Hàm, Cầu Giấy',
    patterns: ['giat la', 'vu pham ham'],
  },
  {
    nodeId: 'ddn_gara',
    shortLabel: 'Tiệm bảo dưỡng xe',
    address: '86 Dương Đình Nghệ, Cầu Giấy',
    patterns: ['bao duong xe', 'duong dinh nghe', 'gara'],
  },
  {
    nodeId: 'dt_cafe',
    shortLabel: 'Cà phê Góc Duy Tân',
    address: '15 Duy Tân, Dịch Vọng Hậu, Cầu Giấy',
    patterns: ['ca phe den', 'ca phe', 'highlands', 'tra sua'],
  },
  {
    nodeId: 'ttt_comga',
    shortLabel: 'Cơm gà Trần Thái Tông',
    address: 'Trần Thái Tông, Dịch Vọng, Cầu Giấy',
    patterns: ['com ga', 'com tam', 'tran thai tong'],
  },
  {
    nodeId: 'dvh_com',
    shortLabel: 'Cơm văn phòng',
    address: 'Phố Dịch Vọng Hậu, Cầu Giấy',
    patterns: ['com van phong', 'dich vong hau'],
  },
  {
    nodeId: 'xt_165',
    shortLabel: 'KTX An Hòa · Xuân Thủy',
    address: '16 ngõ 165 Xuân Thủy, Cầu Giấy',
    patterns: ['ktx an hoa', 'xuan thuy', 'ngo 165'],
  },
  {
    nodeId: 'ph_ttt',
    shortLabel: 'Bến xe Mỹ Đình',
    address: '20 Phạm Hùng, Mỹ Đình',
    patterns: ['my dinh', 'pham hung', 'ton that thuyet'],
  },
  {
    nodeId: 'tt_cv',
    shortLabel: 'Công viên Cầu Giấy',
    address: 'Thành Thái, Dịch Vọng, Cầu Giấy',
    patterns: ['cong vien cau giay', 'thanh thai'],
  },
  {
    nodeId: 'cg_tdn',
    shortLabel: 'Trần Đăng Ninh · Cầu Giấy',
    address: 'Trần Đăng Ninh, Dịch Vọng, Cầu Giấy',
    patterns: ['tran dang ninh', 'chua ha', 'cau giay'],
  },
  {
    nodeId: 'hqv_nps',
    shortLabel: 'Hoàng Quốc Việt',
    address: 'Hoàng Quốc Việt - Nguyễn Phong Sắc, Cầu Giấy',
    patterns: ['hoang quoc viet', 'nguyen phong sac'],
  },
];

function stripDeliveryNoise(raw: string): string {
  return raw
    .replace(/,\s*(?:một phần|ít cay|ít đá|xe máy|ô tô|4 chỗ|7 chỗ|hoàn thành|hủy trước.*|không thu phí|giao\b.*).*$/i, '')
    .trim();
}

export function getCauGiayNodeById(nodeId: string): CauGiayNode | undefined {
  return NODE_BY_ID.get(nodeId);
}

export function resolveCauGiayPlace(
  rawText: string,
  explicitNodeId?: string,
  role: 'pickup' | 'dropoff' = 'pickup',
  explicitAddress?: string,
): ResolvedPlace {
  const cleaned = stripDeliveryNoise(rawText);
  if (explicitNodeId && NODE_BY_ID.has(explicitNodeId)) {
    const node = NODE_BY_ID.get(explicitNodeId)!;
    return {
      node,
      shortLabel: cleaned || node.landmark?.shortLabel || node.name,
      address: explicitAddress || node.landmark?.address || node.name,
    };
  }

  const normalizedClean = normalizeText(cleaned);
  const normalizedRaw = normalizeText(rawText);
  const searchTarget = normalizedClean || normalizedRaw;

  if (searchTarget === 'nha' || searchTarget.startsWith('nha,') || searchTarget.startsWith('nha ')) {
    const home = getNodeOrFallback('an_binh');
    return {
      node: home,
      shortLabel: 'Nhà · Chung cư An Bình',
      address: explicitAddress || home.landmark?.address || home.name,
    };
  }

  for (const matcher of PLACE_MATCHERS) {
    if (matcher.patterns.some((pattern) => searchTarget.includes(pattern))) {
      const node = getNodeOrFallback(matcher.nodeId);
      return {
        node,
        shortLabel: matcher.shortLabel,
        address: explicitAddress || matcher.address,
      };
    }
  }

  const fallbackId = role === 'pickup' ? 'an_binh' : 'dt_minhan';
  const fallbackNode = getNodeOrFallback(fallbackId);
  return {
    node: fallbackNode,
    shortLabel: cleaned || fallbackNode.landmark?.shortLabel || fallbackNode.name,
    address: explicitAddress || fallbackNode.landmark?.address || fallbackNode.name,
  };
}
