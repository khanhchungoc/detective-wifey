import type {
  CauGiayEdge,
  CauGiayNode,
  MapPolygonFeature,
  MapPolylineFeature,
  MapStreetLabel,
} from './types';

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 1100;

/** Approximate scale in Hanoi's Cau Giay District (1 SVG unit ~ 4.2 meters). */
export const METERS_PER_UNIT = 4.2;

export const CAU_GIAY_NODES: ReadonlyArray<CauGiayNode> = [
  // Hoang Quoc Viet (Northern Corridor)
  { id: 'hqv_pvd', name: 'Hoàng Quốc Việt - Phạm Văn Đồng', x: 165, y: 88, lat: 21.0462, lng: 105.7815 },
  { id: 'hqv_tc', name: 'Hoàng Quốc Việt - Trần Cung', x: 300, y: 84, lat: 21.0464, lng: 105.7872 },
  { id: 'hqv_nps', name: 'Hoàng Quốc Việt - Nguyễn Phong Sắc', x: 416, y: 80, lat: 21.0465, lng: 105.7921 },
  { id: 'hqv_th', name: 'Hoàng Quốc Việt - Tô Hiệu', x: 496, y: 78, lat: 21.0466, lng: 105.7955 },
  { id: 'hqv_nvh', name: 'Hoàng Quốc Việt - Nguyễn Văn Huyên', x: 586, y: 76, lat: 21.0467, lng: 105.7993 },
  { id: 'hqv_buoi', name: 'Hoàng Quốc Việt - Bưởi', x: 716, y: 72, lat: 21.0469, lng: 105.8048 },

  // Nghia Tan / To Hieu / Tran Dang Ninh
  { id: 'th_nps', name: 'Tô Hiệu - Nguyễn Phong Sắc', x: 416, y: 134, lat: 21.0439, lng: 105.7921 },
  { id: 'th_tdn', name: 'Tô Hiệu - Trần Đăng Ninh', x: 498, y: 138, lat: 21.0437, lng: 105.7956 },
  { id: 'nvh_nd', name: 'Nguyễn Văn Huyên - CV Nghĩa Đô', x: 586, y: 142, lat: 21.0434, lng: 105.7993 },

  // Xuan Thuy - Cau Giay Corridor
  { id: 'xt_md', name: 'Ngã tư Mai Dịch', x: 165, y: 184, lat: 21.0366, lng: 105.7815 },
  {
    id: 'iph_241',
    name: 'Indochina Plaza Hanoi (IPH) - 241 Xuân Thủy',
    x: 218,
    y: 186,
    lat: 21.0367,
    lng: 105.7834,
    landmark: {
      shortLabel: 'Indochina Plaza · 241 Xuân Thủy',
      address: 'Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy',
      category: 'home',
    },
  },
  {
    id: 'xt_165',
    name: 'KTX An Hòa - Ngõ 165 Xuân Thủy',
    x: 294,
    y: 188,
    lat: 21.0368,
    lng: 105.7869,
    landmark: {
      shortLabel: 'KTX An Hòa',
      address: '16 ngõ 165 Xuân Thủy, Cầu Giấy',
      category: 'home',
    },
  },
  { id: 'xt_nps', name: 'Xuân Thủy - Trần Thái Tông', x: 416, y: 192, lat: 21.0370, lng: 105.7921 },
  { id: 'cg_tdn', name: 'Cầu Giấy - Trần Đăng Ninh', x: 516, y: 202, lat: 21.0359, lng: 105.7963 },
  { id: 'cg_nvh', name: 'Cầu Giấy - Nguyễn Văn Huyên', x: 586, y: 212, lat: 21.0351, lng: 105.7993 },
  { id: 'cg_o', name: 'Nút giao Ô Cầu Giấy - Đường Láng', x: 742, y: 232, lat: 21.0332, lng: 105.8058 },

  // Dich Vong Hau / Duy Tan Tech Hub
  {
    id: 'dvh_com',
    name: 'Quán Cơm Dịch Vọng Hậu',
    x: 342,
    y: 268,
    lat: 21.0332,
    lng: 105.7889,
    landmark: {
      shortLabel: 'Cơm văn phòng',
      address: 'Phố Dịch Vọng Hậu, Cầu Giấy',
      category: 'restaurant',
    },
  },
  {
    id: 'ttt_comga',
    name: 'Cơm gà Trần Thái Tông',
    x: 416,
    y: 288,
    lat: 21.0324,
    lng: 105.7921,
    landmark: {
      shortLabel: 'Cơm gà văn phòng',
      address: 'Trần Thái Tông, Dịch Vọng, Cầu Giấy',
      category: 'restaurant',
    },
  },
  { id: 'ph_dt', name: 'Phạm Hùng - Duy Tân', x: 165, y: 346, lat: 21.0301, lng: 105.7815 },
  {
    id: 'dt_cafe',
    name: 'Cà phê Góc Duy Tân',
    x: 274,
    y: 348,
    lat: 21.0302,
    lng: 105.7861,
    landmark: {
      shortLabel: 'Cà phê Duy Tân',
      address: '15 Duy Tân, Dịch Vọng Hậu, Cầu Giấy',
      category: 'cafe',
    },
  },
  {
    id: 'dt_minhan',
    name: 'Tòa Minh An - 28 Duy Tân',
    x: 348,
    y: 350,
    lat: 21.0303,
    lng: 105.7892,
    landmark: {
      shortLabel: 'Technosoft · 28 Duy Tân',
      address: 'Tòa Minh An, 28 Duy Tân, Cầu Giấy',
      category: 'office',
    },
  },
  { id: 'dt_ttt', name: 'Duy Tân - Trần Thái Tông', x: 416, y: 352, lat: 21.0304, lng: 105.7921 },
  { id: 'tt_cv', name: 'Thành Thái - Công viên Cầu Giấy', x: 492, y: 366, lat: 21.0297, lng: 105.7953 },
  { id: 'tcg_nvh', name: 'Trương Công Giai - Nguyễn Văn Huyên', x: 582, y: 320, lat: 21.0312, lng: 105.7991 },

  // Ton That Thuyet & Yen Hoa / Nguyen Khang
  {
    id: 'ph_ttt',
    name: 'Phạm Hùng - Bến xe Mỹ Đình',
    x: 165,
    y: 432,
    lat: 21.0272,
    lng: 105.7815,
    landmark: {
      shortLabel: 'Bến xe Mỹ Đình',
      address: '20 Phạm Hùng, Mỹ Đình, Nam Từ Liêm',
      category: 'transit',
    },
  },
  { id: 'ttt_dvh', name: 'Tôn Thất Thuyết - Dịch Vọng Hậu', x: 312, y: 434, lat: 21.0273, lng: 105.7877 },
  { id: 'ttt_ttt', name: 'Tôn Thất Thuyết - Trần Thái Tông', x: 416, y: 436, lat: 21.0274, lng: 105.7921 },
  { id: 'tk_tt', name: 'Thành Thái - Trung Kính', x: 494, y: 444, lat: 21.0271, lng: 105.7954 },
  { id: 'yh_cc', name: 'Yên Hòa - Hoa Bằng', x: 616, y: 364, lat: 21.0296, lng: 105.8005 },
  {
    id: 'nk_45',
    name: '45 Nguyễn Khang',
    x: 706,
    y: 372,
    lat: 21.0294,
    lng: 105.8043,
    landmark: {
      shortLabel: '45 Nguyễn Khang',
      address: '45 Nguyễn Khang, Yên Hòa, Cầu Giấy',
      category: 'hotel',
    },
  },
  { id: 'nk_361', name: 'Nguyễn Khang - Cầu 361', x: 692, y: 468, lat: 21.0256, lng: 105.8037 },

  // Duong Dinh Nghe - Keangnam - Mac Thai To
  { id: 'ph_ddn', name: 'Phạm Hùng - Dương Đình Nghệ', x: 165, y: 562, lat: 21.0211, lng: 105.7815 },
  {
    id: 'keangnam',
    name: 'Tòa nhà Keangnam Landmark 72',
    x: 146,
    y: 612,
    lat: 21.0172,
    lng: 105.7807,
    landmark: {
      shortLabel: 'Keangnam Landmark 72',
      address: 'Phạm Hùng, Mễ Trì, giáp Cầu Giấy',
      category: 'office',
    },
  },
  { id: 'ddn_nc', name: 'Dương Đình Nghệ - Nguyễn Chánh', x: 344, y: 564, lat: 21.0212, lng: 105.7890 },
  {
    id: 'ddn_gara',
    name: 'Tiệm bảo dưỡng xe Cầu Giấy',
    x: 406,
    y: 564,
    lat: 21.0212,
    lng: 105.7916,
    landmark: {
      shortLabel: 'Tiệm bảo dưỡng xe',
      address: '86 Dương Đình Nghệ, Yên Hòa, Cầu Giấy',
      category: 'service',
    },
  },
  { id: 'ddn_tk', name: 'Dương Đình Nghệ - Trung Kính', x: 502, y: 564, lat: 21.0212, lng: 105.7957 },
  { id: 'yh_th', name: 'Yên Hòa - Hạ Yên Quyết', x: 598, y: 564, lat: 21.0212, lng: 105.7998 },
  {
    id: 'com_nieu',
    name: 'Cơm Niêu Phố Cổ',
    x: 642,
    y: 564,
    lat: 21.0212,
    lng: 105.8016,
    landmark: {
      shortLabel: 'Cơm Niêu Phố Cổ',
      address: 'Cầu Yên Hòa, Nguyễn Khang, Cầu Giấy',
      category: 'restaurant',
    },
  },
  { id: 'nk_yh', name: 'Nguyễn Khang - Cầu Yên Hòa', x: 682, y: 564, lat: 21.0212, lng: 105.8033 },

  // Trung Kinh - Vu Pham Ham - Mac Thai Tong
  { id: 'nc_mtt', name: 'Nguyễn Chánh - Mạc Thái Tông', x: 344, y: 632, lat: 21.0180, lng: 105.7890 },
  {
    id: 'san_bong',
    name: 'Sân bóng Trung Kính',
    x: 446,
    y: 626,
    lat: 21.0183,
    lng: 105.7933,
    landmark: {
      shortLabel: 'Sân bóng Trung Kính',
      address: 'Mạc Thái Tông - Trung Kính, Cầu Giấy',
      category: 'sports',
    },
  },
  { id: 'tk_mtt', name: 'Trung Kính - Mạc Thái Tông', x: 508, y: 630, lat: 21.0181, lng: 105.7959 },
  { id: 'nc_vph', name: 'Nguyễn Chánh - Vũ Phạm Hàm', x: 344, y: 696, lat: 21.0151, lng: 105.7890 },
  {
    id: 'vph_giat',
    name: 'Tiệm giặt là Vũ Phạm Hàm',
    x: 438,
    y: 692,
    lat: 21.0153,
    lng: 105.7930,
    landmark: {
      shortLabel: 'Tiệm giặt là',
      address: '62 Vũ Phạm Hàm, Trung Hòa, Cầu Giấy',
      category: 'service',
    },
  },
  { id: 'tk_vph', name: 'Trung Kính - Vũ Phạm Hàm', x: 514, y: 690, lat: 21.0154, lng: 105.7962 },
  { id: 'nk_th', name: 'Nguyễn Khang - Cầu Trung Hòa', x: 664, y: 684, lat: 21.0157, lng: 105.8025 },

  // Home Area: Ngo 68 Trung Kinh - Chung cu An Binh
  { id: 'tk_68', name: 'Trung Kính - Ngõ 68', x: 520, y: 748, lat: 21.0128, lng: 105.7965 },
  {
    id: 'an_binh',
    name: 'Chung cư An Bình',
    x: 562,
    y: 756,
    lat: 21.0124,
    lng: 105.7982,
    landmark: {
      shortLabel: 'Nhà · Chung cư An Bình',
      address: '18 ngõ 68 Trung Kính, Cầu Giấy',
      category: 'home',
    },
  },
  { id: 'tk_mth', name: 'Trung Kính - Mạc Thái Tổ', x: 526, y: 806, lat: 21.0102, lng: 105.7967 },

  // Me Tri - Tran Duy Hung Southern Corridor
  { id: 'ph_mt', name: 'Phạm Hùng - Mễ Trì', x: 165, y: 690, lat: 21.0154, lng: 105.7815 },
  { id: 'ph_tdh', name: 'Nút giao Trần Duy Hưng - Phạm Hùng', x: 184, y: 924, lat: 21.0046, lng: 105.7823 },
  {
    id: 'sieu_thi',
    name: 'Siêu thị Big C / Go! Thăng Long',
    x: 310,
    y: 892,
    lat: 21.0061,
    lng: 105.7876,
    landmark: {
      shortLabel: 'Siêu thị · Trần Duy Hưng',
      address: '222 Trần Duy Hưng, Trung Hòa, Cầu Giấy',
      category: 'mall',
    },
  },
  { id: 'tdh_nc', name: 'Trần Duy Hưng - Nguyễn Chánh', x: 344, y: 886, lat: 21.0064, lng: 105.7890 },
  { id: 'tdh_hmg', name: 'Trần Duy Hưng - Hoàng Minh Giám', x: 438, y: 874, lat: 21.0069, lng: 105.7930 },
  { id: 'tdh_tk', name: 'Trần Duy Hưng - Trung Kính', x: 534, y: 860, lat: 21.0076, lng: 105.7970 },
  { id: 'tdh_nk', name: 'Trần Duy Hưng - Nguyễn Khang - Láng', x: 648, y: 844, lat: 21.0083, lng: 105.8018 },
];

export const CAU_GIAY_EDGES: ReadonlyArray<CauGiayEdge> = [
  // Hoang Quoc Viet (Highway)
  { from: 'hqv_pvd', to: 'hqv_tc', streetName: 'Hoàng Quốc Việt', tier: 'highway' },
  { from: 'hqv_tc', to: 'hqv_nps', streetName: 'Hoàng Quốc Việt', tier: 'highway' },
  { from: 'hqv_nps', to: 'hqv_th', streetName: 'Hoàng Quốc Việt', tier: 'highway' },
  { from: 'hqv_th', to: 'hqv_nvh', streetName: 'Hoàng Quốc Việt', tier: 'highway' },
  { from: 'hqv_nvh', to: 'hqv_buoi', streetName: 'Hoàng Quốc Việt', tier: 'highway' },

  // Pham Hung (Ring Road 3 Highway)
  { from: 'hqv_pvd', to: 'xt_md', streetName: 'Phạm Văn Đồng', tier: 'highway' },
  { from: 'xt_md', to: 'ph_dt', streetName: 'Phạm Hùng', tier: 'highway' },
  { from: 'ph_dt', to: 'ph_ttt', streetName: 'Phạm Hùng', tier: 'highway' },
  { from: 'ph_ttt', to: 'ph_ddn', streetName: 'Phạm Hùng', tier: 'highway' },
  { from: 'ph_ddn', to: 'keangnam', streetName: 'Phạm Hùng', tier: 'highway' },
  { from: 'keangnam', to: 'ph_mt', streetName: 'Phạm Hùng', tier: 'highway' },
  { from: 'ph_mt', to: 'ph_tdh', streetName: 'Phạm Hùng', tier: 'highway' },

  // Xuan Thuy - Cau Giay (Primary / Highway corridor)
  { from: 'xt_md', to: 'iph_241', streetName: 'Xuân Thủy', tier: 'highway' },
  { from: 'iph_241', to: 'xt_165', streetName: 'Xuân Thủy', tier: 'highway' },
  { from: 'xt_165', to: 'xt_nps', streetName: 'Xuân Thủy', tier: 'highway' },
  { from: 'xt_nps', to: 'cg_tdn', streetName: 'Cầu Giấy', tier: 'highway' },
  { from: 'cg_tdn', to: 'cg_nvh', streetName: 'Cầu Giấy', tier: 'highway' },
  { from: 'cg_nvh', to: 'cg_o', streetName: 'Cầu Giấy', tier: 'highway' },

  // Duong Lang / Buoi (Eastern border Highway)
  { from: 'hqv_buoi', to: 'cg_o', streetName: 'Đường Bưởi', tier: 'highway', via: [[732, 152]] },
  { from: 'cg_o', to: 'nk_45', streetName: 'Nguyễn Khang', tier: 'primary', via: [[718, 302]] },
  { from: 'nk_45', to: 'nk_361', streetName: 'Nguyễn Khang', tier: 'primary' },
  { from: 'nk_361', to: 'nk_yh', streetName: 'Nguyễn Khang', tier: 'primary' },
  { from: 'nk_yh', to: 'nk_th', streetName: 'Nguyễn Khang', tier: 'primary' },
  { from: 'nk_th', to: 'tdh_nk', streetName: 'Nguyễn Khang', tier: 'primary' },

  // Tran Duy Hung (Southern Highway)
  { from: 'ph_tdh', to: 'sieu_thi', streetName: 'Trần Duy Hưng', tier: 'highway' },
  { from: 'sieu_thi', to: 'tdh_nc', streetName: 'Trần Duy Hưng', tier: 'highway' },
  { from: 'tdh_nc', to: 'tdh_hmg', streetName: 'Trần Duy Hưng', tier: 'highway' },
  { from: 'tdh_hmg', to: 'tdh_tk', streetName: 'Trần Duy Hưng', tier: 'highway' },
  { from: 'tdh_tk', to: 'tdh_nk', streetName: 'Trần Duy Hưng', tier: 'highway' },

  // Nguyen Phong Sac - Tran Thai Tong - Trung Kinh Axis
  { from: 'hqv_nps', to: 'th_nps', streetName: 'Nguyễn Phong Sắc', tier: 'primary' },
  { from: 'th_nps', to: 'xt_nps', streetName: 'Nguyễn Phong Sắc', tier: 'primary' },
  { from: 'xt_nps', to: 'ttt_comga', streetName: 'Trần Thái Tông', tier: 'primary' },
  { from: 'ttt_comga', to: 'dt_ttt', streetName: 'Trần Thái Tông', tier: 'primary' },
  { from: 'dt_ttt', to: 'ttt_ttt', streetName: 'Trần Thái Tông', tier: 'primary' },

  // To Hieu - Tran Dang Ninh - Nguyen Van Huyen
  { from: 'hqv_th', to: 'th_tdn', streetName: 'Tô Hiệu', tier: 'secondary' },
  { from: 'th_nps', to: 'th_tdn', streetName: 'Tô Hiệu', tier: 'secondary' },
  { from: 'th_tdn', to: 'cg_tdn', streetName: 'Trần Đăng Ninh', tier: 'secondary' },
  { from: 'hqv_nvh', to: 'nvh_nd', streetName: 'Nguyễn Văn Huyên', tier: 'primary' },
  { from: 'nvh_nd', to: 'cg_nvh', streetName: 'Nguyễn Văn Huyên', tier: 'primary' },
  { from: 'cg_nvh', to: 'tcg_nvh', streetName: 'Nguyễn Văn Huyên', tier: 'primary' },
  { from: 'tcg_nvh', to: 'tt_cv', streetName: 'Trương Công Giai', tier: 'primary', via: [[540, 346]] },

  // Duy Tan & Dich Vong Hau
  { from: 'xt_165', to: 'dvh_com', streetName: 'Dịch Vọng Hậu', tier: 'alley', via: [[322, 232]] },
  { from: 'dvh_com', to: 'ttt_comga', streetName: 'Dịch Vọng Hậu', tier: 'alley' },
  { from: 'dvh_com', to: 'dt_minhan', streetName: 'Dịch Vọng Hậu', tier: 'alley' },
  { from: 'ph_dt', to: 'dt_cafe', streetName: 'Duy Tân', tier: 'primary' },
  { from: 'dt_cafe', to: 'dt_minhan', streetName: 'Duy Tân', tier: 'primary' },
  { from: 'dt_minhan', to: 'dt_ttt', streetName: 'Duy Tân', tier: 'primary' },
  { from: 'dt_ttt', to: 'tt_cv', streetName: 'Thành Thái', tier: 'primary' },

  // Ton That Thuyet & Thanh Thai
  { from: 'ph_ttt', to: 'ttt_dvh', streetName: 'Tôn Thất Thuyết', tier: 'primary' },
  { from: 'ttt_dvh', to: 'ttt_ttt', streetName: 'Tôn Thất Thuyết', tier: 'primary' },
  { from: 'ttt_ttt', to: 'tk_tt', streetName: 'Tôn Thất Thuyết', tier: 'primary' },
  { from: 'dt_cafe', to: 'ttt_dvh', streetName: 'Ngõ 15 Duy Tân', tier: 'alley', via: [[292, 392]] },
  { from: 'tt_cv', to: 'tk_tt', streetName: 'Thành Thái', tier: 'primary' },

  // Yen Hoa - Trung Kinh
  { from: 'tcg_nvh', to: 'yh_cc', streetName: 'Yên Hòa', tier: 'secondary' },
  { from: 'yh_cc', to: 'nk_45', streetName: 'Yên Hòa', tier: 'secondary' },
  { from: 'tk_tt', to: 'yh_cc', streetName: 'Khúc Thừa Dụ', tier: 'secondary', via: [[555, 412]] },
  { from: 'tk_tt', to: 'ddn_tk', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'ddn_tk', to: 'tk_mtt', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'tk_mtt', to: 'tk_vph', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'tk_vph', to: 'tk_68', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'tk_68', to: 'tk_mth', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'tk_mth', to: 'tdh_tk', streetName: 'Trung Kính', tier: 'primary' },
  { from: 'tk_68', to: 'an_binh', streetName: 'Ngõ 68 Trung Kính', tier: 'alley' },

  // Duong Dinh Nghe & Nguyen Chanh
  { from: 'ph_ddn', to: 'ddn_nc', streetName: 'Dương Đình Nghệ', tier: 'primary' },
  { from: 'ddn_nc', to: 'ddn_gara', streetName: 'Dương Đình Nghệ', tier: 'primary' },
  { from: 'ddn_gara', to: 'ddn_tk', streetName: 'Dương Đình Nghệ', tier: 'primary' },
  { from: 'ddn_tk', to: 'yh_th', streetName: 'Yên Hòa', tier: 'secondary' },
  { from: 'yh_th', to: 'com_nieu', streetName: 'Yên Hòa', tier: 'secondary' },
  { from: 'com_nieu', to: 'nk_yh', streetName: 'Cầu Yên Hòa', tier: 'secondary' },
  { from: 'yh_cc', to: 'yh_th', streetName: 'Hoa Bằng', tier: 'alley', via: [[605, 468]] },

  // Nguyen Chanh N-S
  { from: 'ttt_dvh', to: 'ddn_nc', streetName: 'Nguyễn Chánh', tier: 'secondary', via: [[336, 502]] },
  { from: 'ddn_nc', to: 'nc_mtt', streetName: 'Nguyễn Chánh', tier: 'primary' },
  { from: 'nc_mtt', to: 'nc_vph', streetName: 'Nguyễn Chánh', tier: 'primary' },
  { from: 'nc_vph', to: 'tdh_nc', streetName: 'Nguyễn Chánh', tier: 'primary' },

  // Mac Thai Tong & Vu Pham Ham & Mac Thai To
  { from: 'nc_mtt', to: 'san_bong', streetName: 'Mạc Thái Tông', tier: 'secondary' },
  { from: 'san_bong', to: 'tk_mtt', streetName: 'Mạc Thái Tông', tier: 'secondary' },
  { from: 'nc_vph', to: 'vph_giat', streetName: 'Vũ Phạm Hàm', tier: 'primary' },
  { from: 'vph_giat', to: 'tk_vph', streetName: 'Vũ Phạm Hàm', tier: 'primary' },
  { from: 'tk_vph', to: 'nk_th', streetName: 'Vũ Phạm Hàm', tier: 'primary' },
  { from: 'tk_mth', to: 'tdh_hmg', streetName: 'Hoàng Minh Giám', tier: 'secondary', via: [[462, 824]] },
  { from: 'ph_mt', to: 'nc_vph', streetName: 'Mễ Trì - Tú Mỡ', tier: 'secondary', via: [[255, 694]] },
];

export const CAU_GIAY_POLYGONS: ReadonlyArray<MapPolygonFeature> = [
  {
    id: 'park_cau_giay',
    name: 'Công viên Cầu Giấy',
    kind: 'park',
    points: [
      [424, 360],
      [482, 372],
      [486, 434],
      [424, 428],
    ],
    labelPos: [454, 398],
  },
  {
    id: 'lake_cau_giay',
    name: 'Hồ Công viên Cầu Giấy',
    kind: 'water',
    points: [
      [444, 384],
      [470, 388],
      [472, 412],
      [442, 410],
    ],
  },
  {
    id: 'park_nghia_do',
    name: 'Công viên Nghĩa Đô',
    kind: 'park',
    points: [
      [594, 118],
      [666, 114],
      [668, 178],
      [594, 182],
    ],
    labelPos: [630, 148],
  },
  {
    id: 'lake_nghia_do',
    name: 'Hồ Nghĩa Đô',
    kind: 'water',
    points: [
      [614, 134],
      [650, 132],
      [648, 162],
      [612, 164],
    ],
  },
  {
    id: 'campus_dhqg',
    name: 'ĐHQG Hà Nội',
    kind: 'campus',
    points: [
      [182, 110],
      [284, 108],
      [284, 174],
      [182, 174],
    ],
    labelPos: [233, 144],
  },
  {
    id: 'park_trung_hoa',
    name: 'Hồ điều hòa Trung Hòa',
    kind: 'park',
    points: [
      [358, 912],
      [430, 904],
      [434, 962],
      [356, 972],
    ],
    labelPos: [394, 938],
  },
  {
    id: 'lake_trung_hoa',
    name: 'Hồ Nhân Chính',
    kind: 'water',
    points: [
      [372, 924],
      [416, 920],
      [418, 952],
      [370, 956],
    ],
  },
];

export const CAU_GIAY_WATERWAYS: ReadonlyArray<MapPolylineFeature> = [
  {
    id: 'song_to_lich',
    name: 'Sông Tô Lịch',
    kind: 'river',
    width: 14,
    points: [
      [756, 0],
      [756, 135],
      [750, 232],
      [732, 310],
      [718, 376],
      [704, 470],
      [694, 566],
      [676, 686],
      [660, 848],
      [646, 1020],
      [638, 1100],
    ],
  },
  {
    id: 'bridge_cau_giay',
    name: 'Cầu Giấy',
    kind: 'bridge',
    width: 12,
    points: [[732, 230], [776, 236]],
  },
  {
    id: 'bridge_361',
    name: 'Cầu 361',
    kind: 'bridge',
    width: 7,
    points: [[690, 468], [732, 472]],
  },
  {
    id: 'bridge_yen_hoa',
    name: 'Cầu Yên Hòa',
    kind: 'bridge',
    width: 8,
    points: [[680, 564], [722, 568]],
  },
  {
    id: 'bridge_trung_hoa',
    name: 'Cầu Trung Hòa',
    kind: 'bridge',
    width: 8,
    points: [[662, 684], [704, 688]],
  },
];

export const CAU_GIAY_STREET_LABELS: ReadonlyArray<MapStreetLabel> = [
  { id: 'lbl_hqv', text: 'Hoàng Quốc Việt', x: 356, y: 82, angle: -1.5, tier: 'highway' },
  { id: 'lbl_xt', text: 'Xuân Thủy', x: 245, y: 186, angle: 1.5, tier: 'highway' },
  { id: 'lbl_cg', text: 'Cầu Giấy', x: 642, y: 218, angle: 7.5, tier: 'highway' },
  { id: 'lbl_ph', text: 'Phạm Hùng', x: 165, y: 500, angle: -90, tier: 'highway' },
  { id: 'lbl_dt', text: 'Duy Tân', x: 240, y: 347, angle: 1, tier: 'primary' },
  { id: 'lbl_ttt_ew', text: 'Tôn Thất Thuyết', x: 262, y: 433, angle: 1, tier: 'primary' },
  { id: 'lbl_ttt_ns', text: 'Trần Thái Tông', x: 416, y: 246, angle: -90, tier: 'primary' },
  { id: 'lbl_nps', text: 'Nguyễn Phong Sắc', x: 416, y: 112, angle: -90, tier: 'primary' },
  { id: 'lbl_nvh', text: 'Nguyễn Văn Huyên', x: 584, y: 268, angle: -90, tier: 'primary' },
  { id: 'lbl_ddn', text: 'Dương Đình Nghệ', x: 264, y: 563, angle: 0.5, tier: 'primary' },
  { id: 'lbl_tk', text: 'Trung Kính', x: 505, y: 512, angle: -87, tier: 'primary' },
  { id: 'lbl_vph', text: 'Vũ Phạm Hàm', x: 392, y: 694, angle: -1.5, tier: 'primary' },
  { id: 'lbl_nc', text: 'Nguyễn Chánh', x: 344, y: 792, angle: -90, tier: 'primary' },
  { id: 'lbl_nk', text: 'Nguyễn Khang', x: 678, y: 625, angle: -81, tier: 'primary' },
  { id: 'lbl_tdh', text: 'Trần Duy Hưng', x: 486, y: 867, angle: -8, tier: 'highway' },
  { id: 'lbl_mtt', text: 'Mạc Thái Tông', x: 395, y: 629, angle: -1, tier: 'secondary' },
  { id: 'lbl_lang', text: 'Đường Láng', x: 765, y: 412, angle: -82, tier: 'highway' },
];

/** Peripheral arterial roads (Lang, Ho Tung Mau, Nguyen Chi Thanh, Le Van Luong) for continuous map edges. */
export const CAU_GIAY_PERIPHERAL_ROADS: ReadonlyArray<CauGiayEdge> = [
  { from: 'hqv_buoi', to: 'cg_o', streetName: 'Đường Bưởi', tier: 'highway', via: [[732, 152]] },
];

export const CAU_GIAY_DECORATIVE_LINES: ReadonlyArray<{
  id: string;
  tier: 'highway' | 'primary' | 'secondary' | 'alley';
  points: ReadonlyArray<readonly [number, number]>;
}> = [
  // Duong Lang (east bank of To Lich River)
  {
    id: 'ext_lang',
    tier: 'highway',
    points: [
      [786, 0],
      [782, 145],
      [772, 236],
      [754, 382],
      [738, 474],
      [726, 568],
      [708, 688],
      [692, 850],
      [678, 1020],
      [670, 1100],
    ],
  },
  // Ho Tung Mau west extension
  {
    id: 'ext_htm',
    tier: 'highway',
    points: [
      [0, 178],
      [165, 184],
    ],
  },
  // Pham Van Dong north extension
  {
    id: 'ext_pvd',
    tier: 'highway',
    points: [
      [165, 0],
      [165, 88],
    ],
  },
  // Khuat Duy Tien south extension
  {
    id: 'ext_kdt',
    tier: 'highway',
    points: [
      [184, 924],
      [210, 1100],
    ],
  },
  // Dai lo Thang Long west extension
  {
    id: 'ext_dltl',
    tier: 'highway',
    points: [
      [0, 948],
      [184, 924],
    ],
  },
  // Nguyen Chi Thanh east extension
  {
    id: 'ext_nct',
    tier: 'highway',
    points: [
      [648, 844],
      [795, 816],
      [1000, 775],
    ],
  },
  // Kim Ma east extension
  {
    id: 'ext_km',
    tier: 'highway',
    points: [
      [742, 232],
      [890, 250],
      [1000, 266],
    ],
  },
  // Le Van Luong south-east connector
  {
    id: 'ext_lvl',
    tier: 'primary',
    points: [
      [426, 985],
      [672, 940],
      [1000, 885],
    ],
  },
  // Hoang Minh Giam south connector
  {
    id: 'ext_hmg_s',
    tier: 'primary',
    points: [
      [438, 874],
      [420, 1100],
    ],
  },
  // Neighborhood connector lanes (Chua Ha, Yen Hoa alleys, Trung Hoa grid)
  {
    id: 'ext_chua_ha',
    tier: 'alley',
    points: [
      [516, 202],
      [548, 258],
      [582, 320],
    ],
  },
  {
    id: 'ext_ngo_105',
    tier: 'alley',
    points: [
      [212, 268],
      [342, 268],
      [416, 288],
    ],
  },
  {
    id: 'ext_trung_kinh_alleys',
    tier: 'alley',
    points: [
      [444, 748],
      [520, 748],
    ],
  },
  {
    id: 'ext_yen_hoa_grid',
    tier: 'alley',
    points: [
      [555, 492],
      [692, 468],
    ],
  },
  {
    id: 'ext_lang_east_1',
    tier: 'secondary',
    points: [
      [754, 382],
      [920, 396],
      [1000, 402],
    ],
  },
  {
    id: 'ext_lang_east_2',
    tier: 'secondary',
    points: [
      [708, 688],
      [875, 668],
      [1000, 650],
    ],
  },
  {
    id: 'ext_my_dinh_w1',
    tier: 'secondary',
    points: [
      [0, 356],
      [165, 346],
    ],
  },
  {
    id: 'ext_my_dinh_w2',
    tier: 'secondary',
    points: [
      [0, 566],
      [165, 562],
    ],
  },
  {
    id: 'ext_my_dinh_w3',
    tier: 'secondary',
    points: [
      [0, 696],
      [165, 690],
    ],
  },
];

export const CAU_GIAY_CITY_BLOCKS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[185, 212], [282, 212], [282, 326], [185, 326]],
  [[305, 212], [398, 212], [398, 255], [305, 255]],
  [[185, 368], [260, 368], [260, 415], [185, 415]],
  [[286, 368], [398, 368], [398, 418], [286, 418]],
  [[185, 456], [300, 456], [300, 542], [185, 542]],
  [[328, 456], [478, 456], [478, 544], [328, 544]],
  [[518, 466], [588, 466], [588, 544], [518, 544]],
  [[620, 400], [678, 400], [678, 458], [620, 458]],
  [[185, 584], [326, 584], [326, 672], [185, 672]],
  [[362, 584], [488, 584], [488, 614], [362, 614]],
  [[362, 646], [492, 646], [492, 678], [362, 678]],
  [[526, 584], [642, 584], [642, 668], [526, 668]],
  [[192, 718], [326, 718], [326, 868], [192, 868]],
  [[362, 716], [498, 716], [498, 846], [362, 846]],
  [[534, 710], [646, 710], [646, 824], [534, 824]],
  [[436, 102], [484, 102], [484, 178], [436, 178]],
  [[518, 102], [570, 102], [570, 182], [518, 182]],
  [[522, 224], [568, 224], [568, 304], [522, 304]],
  [[786, 266], [920, 280], [920, 368], [768, 368]],
  [[756, 420], [910, 420], [910, 540], [744, 540]],
  [[722, 704], [870, 688], [870, 796], [710, 814]],
];
