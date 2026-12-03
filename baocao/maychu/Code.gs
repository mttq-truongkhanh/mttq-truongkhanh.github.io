/* ==========================================================
   MÁY CHỦ ROBOT BÁO CÁO MTTQ XÃ TRƯỜNG KHÁNH (Google Apps Script)
   - Lưu số liệu các tổ chức gửi lên vào Google Trang tính.
   - Ngày 07 hằng tháng: gửi thư nhắc tổ chức nào chưa gửi số liệu.
   - Ngày 09 hằng tháng: robot tự viết báo cáo tháng hiện tại
     (số liệu tính đến ngày 08); tháng 3, 6, 9, 12 viết thêm báo cáo
     quý I, 6 tháng, 9 tháng, năm (cộng dồn các tháng).
     Báo cáo lưu vào Google Drive và gửi về Gmail.
   Chạy hàm caiDat() một lần để tạo trang tính, thư mục, mã nhập liệu
   và lịch chạy tự động.
   ========================================================== */
if (typeof TextEncoder === "undefined") {
  var TextEncoder = function () {};
  TextEncoder.prototype.encode = function (s) {
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { var d = s.charCodeAt(i + 1); if (d >= 0xDC00 && d <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; } }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  };
}

/* ==========================================================
   DANH MỤC CHỈ TIÊU NHẬP LIỆU - ROBOT BÁO CÁO MTTQ
   Mỗi tổ chức có: (A) nhiệm vụ riêng của tổ chức;
   (B/C) nhiệm vụ MTTQ giao cho cán bộ của tổ chức đó.
   Kiểu: n = số, p = tỷ lệ %, t = chữ ngắn, tt = đoạn chữ,
         s = chọn 1, m = chọn nhiều, list = bảng chỉ tiêu.
   L = chỉ dùng cho báo cáo 6 tháng, 9 tháng, năm.
   ========================================================== */
var DS_VAN_DE = ["giao thông", "thủy lợi", "nước sạch", "môi trường", "đất đai",
  "an ninh trật tự", "giá vật tư, giá nông sản", "việc làm", "y tế, bảo hiểm",
  "giáo dục", "thủ tục hành chính"];

function F(k, t, u, x) {
  var f = { k: k, t: t, u: u || "", type: "n" };
  if (x) for (var p in x) f[p] = x[p];
  return f;
}
function T(k, t, x) { return F(k, t, "", Object.assign({ type: "t" }, x || {})); }
function TT(k, t, x) { return F(k, t, "", Object.assign({ type: "tt" }, x || {})); }
function P(k, t, x) { return F(k, t, "%", Object.assign({ type: "p" }, x || {})); }
function M(k, t, opts, x) { return F(k, t, "", Object.assign({ type: "m", opts: opts }, x || {})); }
function S1(k, t, opts, x) { return F(k, t, "", Object.assign({ type: "s", opts: opts }, x || {})); }
var L = { L: true };

var SCHEMA = [
  /* ------------------------------------------------------ */
  {
    id: "MT", ten: "Ủy ban MTTQ xã (Thường trực, Cơ quan)", ngan: "MTTQ xã",
    mau: "#b3261e", nguoi: "Văn phòng, bộ phận tổng hợp, kế toán của Cơ quan MTTQ xã",
    sections: [
      { id: "MT1", ten: "Thông tin chung của kỳ báo cáo", fields: [
        TT("mt_canCu", "Văn bản căn cứ (nghị quyết, chương trình của năm)", { hint: "Ví dụ: Thực hiện Nghị quyết số 02/NQ-MTTQ-UB ngày 24/01/2026 của Hội nghị Ủy ban MTTQ Việt Nam xã..." }),
        TT("mt_suKien", "Sự kiện chính trị, nhiệm vụ lớn diễn ra trong kỳ", { hint: "Ví dụ: bầu cử đại biểu Quốc hội và HĐND; sắp xếp ấp..." }),
        M("mt_khoKhan", "Khó khăn chủ yếu trong kỳ", ["giá vật tư tăng", "giá nông sản bấp bênh", "phần lớn lao động đi làm ăn xa", "địa bàn rộng", "khối lượng công việc lớn, nhiều nhiệm vụ đột xuất", "thời tiết, thiên tai bất lợi", "dịch bệnh trên cây trồng, vật nuôi", "kinh phí hoạt động còn hạn chế"]),
        T("mt_khoKhanKhac", "Khó khăn khác (nếu có)"),
        S1("mt_tinhHinh", "Tình hình tư tưởng Nhân dân", ["Ổn định, tin tưởng vào sự lãnh đạo của Đảng, sự quản lý, điều hành của chính quyền", "Cơ bản ổn định; còn một số vấn đề Nhân dân quan tâm cần tiếp tục theo dõi", "Có vấn đề phức tạp cần tập trung giải quyết"]),
        M("mt_quanTam", "Vấn đề Nhân dân quan tâm, kiến nghị nhiều", DS_VAN_DE)
      ]},
      { id: "MT2", ten: "Công tác chỉ đạo, hướng dẫn, triển khai", fields: [
        F("mt_keHoach", "Kế hoạch ban hành", "kế hoạch"),
        F("mt_baoCao", "Báo cáo ban hành", "báo cáo"),
        F("mt_congVan", "Công văn, thông báo, hướng dẫn", "văn bản"),
        F("mt_toTrinh", "Tờ trình, đề án, phương án", "văn bản"),
        F("mt_hopBTT", "Cuộc họp Ban Thường trực", "cuộc"),
        F("mt_hoiNghiUB", "Hội nghị Ủy ban MTTQ xã", "hội nghị"),
        F("mt_hnCapTren", "Hội nghị cấp trên tham dự (quán triệt, giao ban, trực tuyến)", "hội nghị"),
        F("mt_hnCapTrenLuot", "Lượt cán bộ dự hội nghị cấp trên", "lượt"),
        F("mt_giaoBanAp", "Giao ban với Ban Công tác Mặt trận ấp", "cuộc"),
        F("mt_lienTich", "Hội nghị liên tịch, giao ban khối Mặt trận - đoàn thể", "cuộc"),
        TT("mt_chiDaoNoiBat", "Việc chỉ đạo, văn bản nổi bật (ghi ngắn)")
      ]},
      { id: "MT3", ten: "Tổ chức, hiệp thương, cán bộ, kiểm tra, thi đua - khen thưởng", fields: [
        F("mt_hiepThuong", "Hội nghị hiệp thương", "cuộc"),
        F("mt_kienToanBCTMT", "Ban Công tác Mặt trận ấp được kiện toàn nhân sự", "ấp", { max: "soAp" }),
        F("mt_bctmtTot", "Ban Công tác Mặt trận ấp xếp loại hoàn thành tốt nhiệm vụ trở lên", "ấp", { max: "soAp", L: true }),
        F("mt_boiDuongTB", "Trưởng Ban Công tác Mặt trận được bồi dưỡng", "đồng chí", { max: "soAp" }),
        F("mt_tapHuanLuot", "Lượt cán bộ được cử tập huấn, bồi dưỡng", "lượt"),
        F("mt_kiemTra", "Cuộc kiểm tra", "cuộc"),
        F("mt_khenTT", "Tập thể được khen thưởng", "tập thể", { hint: "Khen thưởng do MTTQ xã, UBND xã tặng; các Hội chỉ nhập khen thưởng của ngành dọc cấp trên" }),
        F("mt_khenCN", "Cá nhân được khen thưởng", "cá nhân"),
        TT("mt_toChucNoiBat", "Việc nổi bật về tổ chức, cán bộ (ghi ngắn)")
      ]},
      { id: "MT4", ten: "Quỹ \"Vì người nghèo\", Quỹ cứu trợ (kế toán nhập)", fields: [
        F("mt_vnnDauKy", "Quỹ \"Vì người nghèo\": số dư đầu kỳ", "triệu đồng"),
        F("mt_vnnVanDong", "Quỹ \"Vì người nghèo\": vận động trong kỳ", "triệu đồng"),
        F("mt_vnnChi", "Quỹ \"Vì người nghèo\": chi trong kỳ", "triệu đồng"),
        T("mt_vnnChiND", "Nội dung chi chủ yếu", { hint: "Ví dụ: hỗ trợ 01 căn nhà Đại đoàn kết cho hộ cận nghèo" }),
        F("mt_vnnChiTieu", "Chỉ tiêu vận động Quỹ trong năm", "triệu đồng", L),
        F("mt_ctVanDong", "Quỹ cứu trợ: vận động trong kỳ", "triệu đồng"),
        F("mt_ctChi", "Quỹ cứu trợ: chi trong kỳ", "triệu đồng")
      ]},
      { id: "MT5", ten: "Chuyển đổi số, thông tin trên không gian mạng", fields: [
        F("mt_tinBai", "Tin, bài, video, infographic đăng tải", "tin, bài"),
        F("mt_luotXem", "Lượt xem, tương tác", "lượt"),
        F("mt_fanpage", "Tổ chức (MTTQ, đoàn thể) có fanpage hoạt động", "tổ chức", { max: 5 }),
        F("mt_zaloAp", "Nhóm Zalo ấp được duy trì cập nhật", "nhóm", { max: "soAp" }),
        F("mt_soHoa", "Hồ sơ, tài liệu được số hóa", "hồ sơ"),
        P("mt_vbDienTu", "Tỷ lệ văn bản điện tử, ký số"),
        F("mt_matTranSo", "Lượt tương tác, phản ánh trên \"Mặt trận số\"", "lượt"),
        TT("mt_cdsNoiBat", "Việc nổi bật về chuyển đổi số (ghi ngắn)")
      ]},
      { id: "MT6", ten: "Kết quả thực hiện chỉ tiêu nghị quyết", L: true, fields: [
        F("mt_chiTieu", "Bảng chỉ tiêu (sửa tên, kế hoạch, kết quả, đánh giá)", "", { type: "list" })
      ]},
      { id: "MT7", ten: "Hạn chế, nguyên nhân, kiến nghị, nhiệm vụ kỳ tới", fields: [
        M("mt_hanChe", "Hạn chế (chọn các ý phù hợp)", [
          "Ứng dụng công nghệ thông tin, chuyển đổi số trong tuyên truyền, vận động còn hạn chế; kỹ năng số của một bộ phận cán bộ ở ấp còn yếu",
          "Công tác nắm tình hình, dư luận trong Nhân dân có lúc chưa đầy đủ, kịp thời",
          "Hoạt động phản biện xã hội còn ít, chủ yếu lồng ghép góp ý tại các cuộc họp",
          "Việc theo dõi, đôn đốc thực hiện kiến nghị sau giám sát và kiến nghị của cử tri có lúc còn chậm",
          "Chất lượng sinh hoạt chi, tổ hội chưa đồng đều",
          "Một số nhiệm vụ còn dồn vào cuối kỳ",
          "Số liệu báo cáo giữa các tổ chức có lúc chưa thống nhất, chưa kịp thời"]),
        TT("mt_hanCheKhac", "Hạn chế khác (mỗi dòng một ý)"),
        M("mt_nnChuQuan", "Nguyên nhân chủ quan của hạn chế", [
          "cán bộ kiêm nhiệm nhiều việc",
          "kỹ năng số của một bộ phận cán bộ còn hạn chế",
          "kiểm tra, đôn đốc chưa thường xuyên",
          "phương thức tập hợp quần chúng chậm đổi mới",
          "quản lý đoàn viên, hội viên có lúc chưa chặt chẽ"]),
        TT("mt_baiHoc", "Bài học kinh nghiệm (mỗi dòng một ý)", L),
        TT("mt_knDangUy", "Kiến nghị với Đảng ủy, UBND xã"),
        TT("mt_knCapTren", "Kiến nghị với Ủy ban MTTQ cấp trên"),
        TT("mt_nhiemVuToi", "Nhiệm vụ trọng tâm kỳ tới của Ủy ban MTTQ (mỗi dòng một việc)")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "ND", ten: "Hội Nông dân", ngan: "Hội Nông dân", mau: "#2e7d32",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội Nông dân và công chức giúp việc Hội",
    sections: [
      { id: "ND1", ten: "A. Nhiệm vụ của Hội Nông dân", fields: [
        F("nd_ttCuoc", "Tuyên truyền, sinh hoạt, tập huấn do Hội chủ trì hoặc phối hợp", "cuộc"),
        F("nd_ttChuTri", "Trong đó: Hội chủ trì", "cuộc"),
        TT("nd_ttNoiDung", "Nội dung tuyên truyền, tập huấn chủ yếu"),
        F("nd_ttLuot", "Lượt cán bộ, hội viên, nông dân tham dự", "lượt"),
        F("nd_tapHuanKT", "Trong đó: tập huấn, chuyển giao khoa học kỹ thuật", "cuộc"),
        F("nd_hvDauKy", "Tổng số hội viên đầu kỳ", "hội viên"),
        F("nd_hvMoi", "Phát triển hội viên mới", "hội viên"),
        F("nd_hvChiTieu", "Chỉ tiêu phát triển hội viên", "hội viên"),
        F("nd_hvXoa", "Hội viên xóa tên qua rà soát", "hội viên"),
        F("nd_hvTong", "Tổng số hội viên hiện nay", "hội viên"),
        F("nd_doiTuong", "Đối tượng tập hợp theo điều lệ", "người", L),
        F("nd_chiHoi", "Số chi hội", "chi hội"),
        F("nd_chiHoiTot", "Chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên", "chi hội", L),
        P("nd_hoiPhi", "Tỷ lệ thu hội phí"),
        T("nd_sinhHoat", "Tỷ lệ hội viên sinh hoạt (%)", { hint: "60 - 75" }),
        F("nd_kiemTra", "Kiểm tra, giám sát của Hội", "cuộc"),
        F("nd_sxkdXa", "Hộ sản xuất, kinh doanh giỏi cấp xã", "hộ"),
        F("nd_sxkdTP", "Hộ sản xuất, kinh doanh giỏi cấp thành phố", "hộ"),
        F("nd_sxkdTW", "Hộ sản xuất, kinh doanh giỏi cấp Trung ương", "hộ"),
        F("nd_htxMoi", "Hợp tác xã thành lập mới", "hợp tác xã"),
        F("nd_thtMoi", "Tổ hợp tác thành lập mới", "tổ hợp tác"),
        F("nd_thtTV", "Thành viên tổ hợp tác mới", "thành viên"),
        F("nd_clbMoi", "Câu lạc bộ, chi, tổ hội nghề nghiệp thành lập mới", "câu lạc bộ"),
        F("nd_moHinh", "Mô hình sản xuất hiệu quả được duy trì, nhân rộng", "mô hình"),
        F("nd_moHinhHa", "Diện tích các mô hình", "ha"),
        F("nd_tieuThu", "Kết nối tiêu thụ nông sản", "tấn"),
        F("nd_vatTu", "Cung ứng giống, vật tư, chế phẩm (giá trị)", "triệu đồng"),
        F("nd_quyGN", "Quỹ Hỗ trợ nông dân: giải ngân trong kỳ", "triệu đồng"),
        F("nd_quyGNHo", "Số hộ được giải ngân", "hộ"),
        F("nd_quyDuNo", "Quỹ Hỗ trợ nông dân: dư nợ", "triệu đồng"),
        F("nd_quyDuNoHo", "Số hộ đang vay Quỹ", "hộ"),
        F("nd_utDuNo", "Vốn ủy thác Ngân hàng Chính sách xã hội: dư nợ", "tỷ đồng"),
        F("nd_utHo", "Số hộ vay vốn ủy thác", "hộ"),
        P("nd_utQuaHan", "Tỷ lệ nợ quá hạn vốn ủy thác"),
        F("nd_bhxh", "Vận động tham gia bảo hiểm xã hội tự nguyện", "người"),
        F("nd_bhxhChiTieu", "Chỉ tiêu bảo hiểm xã hội tự nguyện", "người"),
        P("nd_bhyt", "Tỷ lệ hội viên có bảo hiểm y tế"),
        F("nd_quaPhan", "Quà hỗ trợ hội viên, nông dân khó khăn", "phần", { hint: "Chỉ nhập phần do Hội trực tiếp vận động, trao tặng; phần MTTQ vận động do cán bộ Hội CCB nhập ở mục C" }),
        F("nd_quaGiaTri", "Giá trị quà", "triệu đồng"),
        F("nd_gao", "Gạo hỗ trợ", "kg"),
        F("nd_congTrinh", "Công trình giao thông nông thôn phối hợp xây dựng", "công trình"),
        F("nd_congTrinhGT", "Giá trị công trình", "triệu đồng"),
        F("nd_hienDat", "Hội viên hiến đất", "m²"),
        F("nd_dongGop", "Hội viên đóng góp tu sửa đường, công trình", "triệu đồng"),
        F("nd_baoBi", "Thu gom bao bì thuốc bảo vệ thực vật", "kg"),
        F("nd_kyNangSo", "Lượt hội viên được hướng dẫn kỹ năng số, cài đặt ứng dụng", "lượt"),
        F("nd_giamSat", "Giám sát do Hội chủ trì", "cuộc", { hint: "Không tính vào số giám sát của MTTQ" }),
        F("nd_gtDang", "Giới thiệu hội viên ưu tú cho Đảng", "hội viên", { hint: "Người dưới 30 tuổi do Đoàn nhập; từ 30 tuổi trở lên do Hội nhập, tránh trùng" }),
        F("nd_khenTT", "Tập thể được khen thưởng", "tập thể", { hint: "Chỉ nhập khen thưởng của ngành dọc cấp trên hoặc chuyên đề riêng của tổ chức" }),
        F("nd_khenCN", "Cá nhân được khen thưởng", "cá nhân"),
        TT("nd_noiBat", "Hoạt động nổi bật khác của Hội (ghi ngắn)"),
        TT("nd_nhiemVuToi", "Nhiệm vụ trọng tâm kỳ tới của Hội (mỗi dòng một việc)")
      ]},
      { id: "ND2", mttq: true, ten: "B. Nhiệm vụ MTTQ giao cho cán bộ Hội Nông dân: dân chủ, giám sát, phản biện xã hội, tiếp xúc cử tri, dân vận", fields: [
        F("gs_tong", "Tổng số cuộc giám sát của MTTQ (chủ trì và phối hợp)", "cuộc", { hint: "Không tính các cuộc do các Hội chủ trì (các Hội tự nhập)" }),
        F("gs_chuTri", "Trong đó: MTTQ chủ trì", "cuộc"),
        M("gs_noiDung", "Nội dung giám sát", ["an sinh xã hội", "cải cách hành chính", "tiếp công dân, giải quyết khiếu nại, tố cáo", "thực hiện dân chủ ở cơ sở", "xây dựng nông thôn mới", "quản lý đất đai", "đầu tư công, công trình dân sinh", "công tác bầu cử", "chính sách bảo hiểm", "phòng, chống tham nhũng, lãng phí, tiêu cực"]),
        F("gs_kn", "Kiến nghị sau giám sát", "kiến nghị"),
        F("gs_knGQ", "Kiến nghị sau giám sát đã được giải quyết", "kiến nghị"),
        F("gs_pbHN", "Hội nghị phản biện xã hội", "hội nghị"),
        F("gs_gopYVB", "Văn bản dự thảo được góp ý", "văn bản"),
        F("gs_gopYDang", "Lượt góp ý xây dựng Đảng, chính quyền, đảng viên", "lượt"),
        F("gs_haiLong", "Phiếu khảo sát sự hài lòng của Nhân dân", "phiếu"),
        F("tx_cuoc", "Hội nghị tiếp xúc cử tri", "hội nghị"),
        F("tx_luot", "Lượt cử tri tham dự", "lượt"),
        F("tx_yKien", "Ý kiến, kiến nghị của cử tri được tổng hợp", "ý kiến"),
        F("tx_giaiTrinh", "Nội dung được giải trình ngay tại hội nghị", "nội dung"),
        F("tx_chuyen", "Nội dung chuyển cấp có thẩm quyền", "nội dung"),
        F("tx_daTL", "Kiến nghị đã có văn bản trả lời, giải quyết", "kiến nghị"),
        M("tx_linhVuc", "Lĩnh vực cử tri kiến nghị nhiều", DS_VAN_DE),
        F("dv_doiThoai", "Hội nghị đối thoại, diễn đàn lắng nghe ý kiến Nhân dân", "cuộc"),
        F("dv_doiThoaiLuot", "Lượt người tham dự đối thoại", "lượt"),
        F("dv_ngheDanAp", "Số ấp đã tổ chức \"Tháng nghe dân nói\"", "ấp", { max: "soAp" }),
        F("dv_ngheDanLuot", "Lượt người tham dự \"Tháng nghe dân nói\"", "lượt"),
        F("dv_dvkDuyTri", "Mô hình \"Dân vận khéo\" được duy trì", "mô hình"),
        F("dv_dvkMoi", "Mô hình \"Dân vận khéo\" xây dựng mới", "mô hình"),
        T("dv_dvkTen", "Tên mô hình \"Dân vận khéo\" tiêu biểu (cách nhau dấu ;)"),
        F("dv_bcTinhHinh", "Báo cáo tình hình Nhân dân, dư luận xã hội", "báo cáo"),
        TT("gs_noiBat", "Việc nổi bật khác (ghi ngắn)")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "PN", ten: "Hội Liên hiệp Phụ nữ (kèm Hội Người cao tuổi)", ngan: "Hội Liên hiệp Phụ nữ", mau: "#ad1457",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội LHPN và công chức giúp việc Hội",
    sections: [
      { id: "PN1", ten: "A. Nhiệm vụ của Hội Liên hiệp Phụ nữ", fields: [
        F("pn_ttCuoc", "Tuyên truyền do Hội chủ trì hoặc phối hợp", "cuộc"),
        F("pn_ttChuTri", "Trong đó: Hội chủ trì", "cuộc"),
        TT("pn_ttNoiDung", "Nội dung tuyên truyền chủ yếu"),
        F("pn_ttLuot", "Lượt hội viên, phụ nữ tham dự", "lượt"),
        F("pn_hvDauKy", "Tổng số hội viên đầu kỳ", "hội viên"),
        F("pn_hvMoi", "Phát triển hội viên mới", "hội viên"),
        F("pn_hvChiTieu", "Chỉ tiêu phát triển hội viên", "hội viên"),
        F("pn_hvXoa", "Hội viên xóa tên qua rà soát", "hội viên"),
        F("pn_hvTong", "Tổng số hội viên hiện nay", "hội viên"),
        F("pn_doiTuong", "Đối tượng tập hợp theo điều lệ", "người", L),
        F("pn_chiHoi", "Số chi hội", "chi hội"),
        F("pn_chiHoiTot", "Chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên", "chi hội", L),
        F("pn_quaPhan", "Quà tặng gia đình chính sách, hộ nghèo, hội viên khó khăn", "phần", { hint: "Chỉ nhập phần do Hội trực tiếp vận động, trao tặng; phần MTTQ vận động do cán bộ Hội CCB nhập ở mục C" }),
        F("pn_quaGiaTri", "Giá trị quà", "triệu đồng"),
        F("pn_gh0dAp", "Ấp duy trì \"Gian hàng 0 đồng\"", "ấp", { max: "soAp" }),
        F("pn_gh0dQuanAo", "Quần áo trao qua \"Gian hàng 0 đồng\"", "bộ"),
        F("pn_gh0dQua", "Quà trao qua \"Gian hàng 0 đồng\"", "phần"),
        F("pn_toMoi", "Tổ, nhóm, câu lạc bộ thành lập mới", "tổ"),
        F("pn_toMoiTV", "Thành viên tổ, nhóm mới", "thành viên"),
        F("pn_toDuyTri", "Tổ, nhóm, câu lạc bộ được duy trì", "tổ"),
        F("pn_toDuyTriTV", "Thành viên tổ, nhóm duy trì", "thành viên"),
        F("pn_ho5k3s", "Hộ đạt tiêu chí \"Gia đình 5 không, 3 sạch, 3 an\" (mới)", "hộ"),
        F("pn_duongHoa", "Công trình \"Đường hoa, nhà sạch\"", "m"),
        F("pn_hoKD", "Hộ kinh doanh nữ được hỗ trợ", "hộ"),
        F("pn_meDoDau", "Trẻ em có hoàn cảnh khó khăn được nhận đỡ đầu (\"Mẹ đỡ đầu\")", "trẻ em"),
        F("pn_utTo", "Tổ vay vốn ủy thác", "tổ"),
        F("pn_utDuNo", "Dư nợ vốn ủy thác", "tỷ đồng"),
        F("pn_utTV", "Thành viên vay vốn ủy thác", "thành viên"),
        P("pn_utQuaHan", "Tỷ lệ nợ quá hạn vốn ủy thác"),
        F("pn_qtdTo", "Tổ phối hợp Quỹ tín dụng nhân dân", "tổ"),
        F("pn_qtdTV", "Thành viên vay qua Quỹ tín dụng nhân dân", "thành viên"),
        F("pn_qtdTien", "Số tiền vay qua Quỹ tín dụng nhân dân", "triệu đồng"),
        F("pn_hoiThi", "Hội thi, hoạt động văn hóa, văn nghệ, thể thao", "cuộc"),
        T("pn_hoiThiTen", "Tên hội thi, hoạt động tiêu biểu (cách nhau dấu ;)"),
        F("pn_kyNangSo", "Lượt hội viên được hướng dẫn kỹ năng số", "lượt"),
        F("pn_giamSat", "Giám sát do Hội chủ trì", "cuộc", { hint: "Không tính vào số giám sát của MTTQ" }),
        F("pn_gtDang", "Giới thiệu hội viên ưu tú cho Đảng", "hội viên", { hint: "Người dưới 30 tuổi do Đoàn nhập; từ 30 tuổi trở lên do Hội nhập, tránh trùng" }),
        F("pn_khenTT", "Tập thể được khen thưởng", "tập thể", { hint: "Chỉ nhập khen thưởng của ngành dọc cấp trên hoặc chuyên đề riêng của tổ chức" }),
        F("pn_khenCN", "Cá nhân được khen thưởng", "cá nhân"),
        TT("pn_noiBat", "Hoạt động nổi bật khác của Hội (ghi ngắn)"),
        TT("pn_nhiemVuToi", "Nhiệm vụ trọng tâm kỳ tới của Hội (mỗi dòng một việc)")
      ]},
      { id: "PN2", ten: "B. Hội Người cao tuổi (do cán bộ Hội Phụ nữ phụ trách)", fields: [
        F("nct_hvTong", "Tổng số hội viên Hội Người cao tuổi", "hội viên"),
        F("nct_hvMoi", "Hội viên kết nạp mới", "hội viên"),
        F("nct_chiHoi", "Số chi hội", "chi hội"),
        F("nct_ttCuoc", "Sinh hoạt, tuyên truyền", "cuộc"),
        F("nct_ttLuot", "Lượt người cao tuổi tham dự", "lượt"),
        F("nct_mungTho", "Người cao tuổi được chúc thọ, mừng thọ", "người"),
        F("nct_quaPhan", "Quà tặng người cao tuổi", "phần"),
        F("nct_quaGiaTri", "Giá trị quà", "triệu đồng"),
        F("nct_clb", "Câu lạc bộ người cao tuổi", "câu lạc bộ"),
        F("nct_clbTV", "Thành viên câu lạc bộ", "thành viên"),
        F("nct_sucKhoe", "Lượt người cao tuổi được khám, tư vấn sức khỏe", "lượt"),
        TT("nct_noiBat", "Hoạt động nổi bật (ghi ngắn)")
      ]},
      { id: "PN3", mttq: true, ten: "C. Nhiệm vụ MTTQ giao cho cán bộ Hội Phụ nữ: dân tộc, tôn giáo, dân chủ cơ sở, Ban Thanh tra nhân dân, tiếp công dân, đơn thư, hòa giải", fields: [
        F("dc_uyTin", "Lượt thăm hỏi, gặp gỡ người có uy tín, chức sắc, chức việc tôn giáo", "lượt"),
        F("dc_leHoi", "Lượt thăm, chúc mừng cơ sở thờ tự, lễ trọng tôn giáo", "lượt"),
        T("dc_dtgNoiBat", "Hoạt động nổi bật trong đồng bào dân tộc, tôn giáo"),
        F("dc_huongUoc", "Ấp rà soát, thực hiện hương ước, quy ước", "ấp", { max: "soAp" }),
        F("dc_ttndGS", "Cuộc giám sát của Ban Thanh tra nhân dân", "cuộc"),
        F("dc_ttndKN", "Kiến nghị của Ban Thanh tra nhân dân", "kiến nghị"),
        F("dc_gsdtCT", "Công trình được Ban Giám sát đầu tư của cộng đồng giám sát", "công trình"),
        F("dc_toGSCD", "Tổ giám sát cộng đồng ở khu dân cư hoạt động", "tổ"),
        F("dc_tiepDan", "Lượt tiếp công dân tại trụ sở MTTQ", "lượt"),
        F("dc_tiepDanPH", "Lượt phối hợp tiếp công dân với Chủ tịch UBND xã", "lượt"),
        F("dc_donNhan", "Đơn thư khiếu nại, tố cáo, kiến nghị, phản ánh tiếp nhận", "đơn"),
        F("dc_donChuyen", "Đơn đã chuyển cơ quan có thẩm quyền", "đơn"),
        F("dc_donGQ", "Đơn đã được giải quyết", "đơn"),
        F("dc_hgVu", "Vụ việc hòa giải ở cơ sở (toàn xã)", "vụ"),
        F("dc_hgThanh", "Vụ hòa giải thành", "vụ"),
        F("dc_hnND", "Hội nghị Nhân dân, hội nghị thực hiện dân chủ ở cơ sở", "cuộc"),
        F("dc_homThu", "Ý kiến qua hòm thư góp ý, kênh phản ánh số", "ý kiến"),
        F("dc_bauTruongAp", "Ấp tổ chức bầu Trưởng ấp", "ấp", { max: "soAp" }),
        TT("dc_noiBat", "Việc nổi bật khác (ghi ngắn)")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "DT", ten: "Đoàn TNCS Hồ Chí Minh", ngan: "Đoàn Thanh niên", mau: "#1565c0",
    nguoi: "Phó Chủ tịch MTTQ - Bí thư Đoàn xã và Ban Thường vụ Đoàn",
    sections: [
      { id: "DT1", ten: "A. Công tác Đoàn, Hội Liên hiệp Thanh niên, Đội", fields: [
        F("dt_ttCuoc", "Tuyên truyền, giáo dục do Đoàn chủ trì hoặc phối hợp", "cuộc"),
        F("dt_ttChuTri", "Trong đó: Đoàn chủ trì", "cuộc"),
        TT("dt_ttNoiDung", "Nội dung tuyên truyền, giáo dục chủ yếu"),
        F("dt_ttLuot", "Lượt đoàn viên, thanh thiếu nhi tham dự", "lượt"),
        F("dt_clbLLT", "Thành viên Câu lạc bộ Lý luận trẻ", "thành viên"),
        F("dt_cotCan", "Cốt cán nắm tình hình tư tưởng thanh thiếu niên", "đồng chí"),
        F("dt_tnLuot", "Hoạt động tình nguyện", "lượt"),
        F("dt_congTrinh", "Công trình, phần việc thanh niên", "công trình"),
        F("dt_congTrinhGT", "Giá trị công trình, phần việc", "triệu đồng"),
        F("dt_duongVS", "Đường được vệ sinh, trồng hoa", "m"),
        F("dt_quaPhan", "Quà tặng do Đoàn vận động", "phần", { hint: "Chỉ nhập phần do Hội trực tiếp vận động, trao tặng; phần MTTQ vận động do cán bộ Hội CCB nhập ở mục C" }),
        F("dt_quaGiaTri", "Giá trị quà", "triệu đồng"),
        F("dt_khoiNghiep", "Dự án khởi nghiệp được hỗ trợ", "dự án"),
        F("dt_vayHo", "Hộ thanh niên được bình xét vay vốn", "hộ"),
        F("dt_vayTien", "Số tiền cho vay", "triệu đồng"),
        F("dt_huongNghiep", "Tư vấn hướng nghiệp, việc làm", "lượt"),
        F("dt_yKienST", "Ý kiến, sáng kiến đưa lên \"Ngân hàng ý kiến sáng tạo\"", "ý kiến"),
        F("dt_ngoaiNgu", "Đoàn viên, cán bộ được nâng cao ngoại ngữ, tin học", "người"),
        F("dt_vhttLuot", "Hoạt động văn hóa, thể thao, thiếu nhi", "lượt"),
        F("dt_kyNangSo", "Hỗ trợ kỹ năng số, kích hoạt VNeID", "lượt"),
        F("dt_kyNangSoTN", "Thanh thiếu nhi được nâng cao kỹ năng số", "người"),
        F("dt_xungKich", "Đội hình thanh niên xung kích giữ gìn an ninh trật tự", "đội hình"),
        F("dt_xungKichTV", "Thành viên đội hình xung kích", "thành viên"),
        F("dt_dvDauKy", "Tổng số đoàn viên đầu kỳ", "đoàn viên"),
        F("dt_dvMoi", "Phát triển đoàn viên mới", "đoàn viên"),
        F("dt_dvChiTieu", "Chỉ tiêu phát triển đoàn viên", "đoàn viên"),
        F("dt_dvXoa", "Đoàn viên xóa tên qua rà soát", "đoàn viên"),
        F("dt_dvTruongThanh", "Đoàn viên trưởng thành Đoàn", "đoàn viên"),
        F("dt_dvTong", "Tổng số đoàn viên hiện nay", "đoàn viên"),
        F("dt_toChuc", "Tổ chức Đoàn trực thuộc", "tổ chức"),
        F("dt_chiDoanTot", "Chi đoàn xếp loại hoàn thành tốt nhiệm vụ trở lên", "chi đoàn", L),
        F("dt_hlhtnTong", "Tổng số hội viên Hội Liên hiệp Thanh niên", "hội viên"),
        F("dt_thanhNien", "Tổng số thanh niên trên địa bàn (đối tượng tập hợp)", "thanh niên", L),
        F("dt_gtDang", "Giới thiệu đoàn viên ưu tú cho Đảng", "đoàn viên", { hint: "Người dưới 30 tuổi do Đoàn nhập; từ 30 tuổi trở lên do Hội nhập, tránh trùng" }),
        F("dt_ketNapDang", "Đoàn viên được kết nạp Đảng", "đoàn viên"),
        F("dt_giamSat", "Giám sát do Đoàn chủ trì", "cuộc", { hint: "Không tính vào số giám sát của MTTQ" }),
        F("dt_khenTT", "Tập thể được khen thưởng", "tập thể", { hint: "Chỉ nhập khen thưởng của ngành dọc cấp trên hoặc chuyên đề riêng của tổ chức" }),
        F("dt_khenCN", "Cá nhân được khen thưởng", "cá nhân"),
        TT("dt_noiBat", "Hoạt động nổi bật khác (ghi ngắn)"),
        TT("dt_nhiemVuToi", "Nhiệm vụ trọng tâm kỳ tới của Đoàn (mỗi dòng một việc)")
      ]},
      { id: "DT2", mttq: true, ten: "B. Nhiệm vụ MTTQ giao cho cán bộ Đoàn: tuyên truyền, các cuộc vận động, phong trào thi đua, khu dân cư, Ngày hội Đại đoàn kết", fields: [
        F("pt_ttCuoc", "Tuyên truyền do MTTQ, Ban Công tác Mặt trận ấp chủ trì", "cuộc", { hint: "Không tính các cuộc do các Hội chủ trì (các Hội tự nhập)" }),
        F("pt_ttLuot", "Lượt người tham dự", "lượt"),
        T("pt_ttChuDe", "Chủ đề tuyên truyền trọng tâm trong kỳ"),
        F("pt_phanBac", "Tin, bài, hoạt động đấu tranh phản bác quan điểm sai trái", "lượt"),
        F("pt_vsmtCuoc", "Ra quân vệ sinh môi trường", "cuộc"),
        F("pt_vsmtLuot", "Lượt người tham gia vệ sinh môi trường", "lượt"),
        F("pt_phatQuang", "Đường được phát quang, trồng hoa", "km"),
        F("pt_cayHoa", "Cây xanh, cây hoa được trồng", "cây"),
        F("pt_toHoaKieng", "Tổ chăm sóc hoa kiểng", "tổ"),
        F("pt_toHoaKiengTV", "Thành viên tổ hoa kiểng", "thành viên"),
        F("pt_tuyenDuong", "Ấp có tuyến đường \"Sáng - xanh - sạch - đẹp - an toàn\"", "ấp", { max: "soAp" }),
        F("pt_dongGopNTM", "Nhân dân đóng góp xây dựng nông thôn mới", "triệu đồng"),
        F("pt_ngayCong", "Ngày công lao động", "ngày công"),
        F("pt_hienDat", "Nhân dân hiến đất", "m²"),
        F("pt_kdcCuoc", "Vận động tự quản, xây dựng đời sống văn hóa ở khu dân cư", "cuộc"),
        F("pt_kdcLuot", "Lượt người tham dự", "lượt"),
        P("pt_hoGDVH", "Tỷ lệ hộ đăng ký gia đình văn hóa"),
        F("pt_toTuQuan", "Tổ, mô hình tự quản (an ninh trật tự, giao thông, môi trường)", "mô hình"),
        F("pt_ngayHoiAp", "Ấp tổ chức Ngày hội Đại đoàn kết toàn dân tộc", "ấp", { max: "soAp" }),
        F("pt_ngayHoiLuot", "Lượt người dự Ngày hội", "lượt"),
        F("pt_congTrinhKDC", "Khu dân cư có công trình, phần việc tiêu biểu", "ấp", { max: "soAp" }),
        F("pt_hvnCuoc", "Tuyên truyền \"Người Việt Nam ưu tiên dùng hàng Việt Nam\"", "cuộc"),
        F("pt_hvnLuot", "Lượt người tham dự", "lượt"),
        F("pt_hvnMuaSam", "Lượt mua sắm hàng Việt", "lượt"),
        F("pt_bdhvsCuoc", "Buổi, lớp \"Bình dân học vụ số\"", "buổi"),
        F("pt_bdhvsLuot", "Lượt người được hướng dẫn kỹ năng số", "lượt"),
        F("pt_htx", "Hợp tác xã trên địa bàn", "hợp tác xã"),
        F("pt_tht", "Tổ hợp tác trên địa bàn", "tổ hợp tác"),
        F("pt_chiToNN", "Chi, tổ hội nghề nghiệp", "chi, tổ hội"),
        F("pt_ocop", "Sản phẩm OCOP đạt từ 3 sao", "sản phẩm"),
        F("pt_thiDua", "Phong trào thi đua được phát động, sơ kết, tổng kết", "phong trào"),
        F("pt_dienHinh", "Điển hình tiên tiến được biểu dương", "điển hình"),
        TT("pt_noiBat", "Việc nổi bật khác (ghi ngắn)")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "CCB", ten: "Hội Cựu chiến binh (kèm Hội Chữ thập đỏ)", ngan: "Hội Cựu chiến binh", mau: "#6d4c41",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội CCB và công chức giúp việc Hội",
    sections: [
      { id: "CCB1", ten: "A. Nhiệm vụ của Hội Cựu chiến binh", fields: [
        F("ccb_ttCuoc", "Sinh hoạt, tuyên truyền do Hội chủ trì hoặc phối hợp", "cuộc"),
        F("ccb_ttChuTri", "Trong đó: Hội chủ trì", "cuộc"),
        TT("ccb_ttNoiDung", "Nội dung sinh hoạt, tuyên truyền chủ yếu"),
        F("ccb_ttLuot", "Lượt cán bộ, hội viên, Nhân dân tham dự", "lượt"),
        F("ccb_nq35", "Hoạt động bảo vệ nền tảng tư tưởng của Đảng (Nghị quyết 35-NQ/TW)", "lượt"),
        F("ccb_tuanTra", "Tuần tra, giữ gìn an ninh trật tự", "cuộc"),
        F("ccb_tuanTraLuot", "Lượt hội viên tham gia tuần tra", "lượt"),
        F("ccb_camHoa", "Đối tượng được giáo dục, cảm hóa", "đối tượng"),
        F("ccb_hgVu", "Vụ việc hội viên tham gia hòa giải", "vụ", { hint: "Các vụ này đã nằm trong số hòa giải toàn xã do Hội Phụ nữ nhập ở mục C" }),
        F("ccb_hgThanh", "Vụ hòa giải thành", "vụ"),
        F("ccb_nguonTin", "Nguồn tin có giá trị cung cấp cho lực lượng chức năng", "nguồn tin"),
        F("ccb_duBi", "Quân nhân dự bị tham gia huấn luyện", "đồng chí"),
        F("ccb_hoNgheo", "Hộ hội viên nghèo còn lại", "hộ"),
        F("ccb_hoCanNgheo", "Hộ hội viên cận nghèo còn lại", "hộ"),
        F("ccb_thoatNgheo", "Hộ hội viên thoát nghèo trong kỳ", "hộ"),
        F("ccb_vonGN", "Vốn giúp nhau", "triệu đồng"),
        F("ccb_vonGNHV", "Hội viên được giúp vốn", "hội viên"),
        F("ccb_utTo", "Tổ vay vốn ủy thác", "tổ"),
        F("ccb_utHo", "Hộ vay vốn ủy thác", "hộ"),
        F("ccb_utDuNo", "Dư nợ vốn ủy thác", "tỷ đồng"),
        P("ccb_utQuaHan", "Tỷ lệ nợ quá hạn"),
        P("ccb_utKhoanh", "Tỷ lệ nợ khoanh"),
        F("ccb_viecLam", "Giải quyết việc làm", "lao động"),
        F("ccb_quaPhan", "Quà tặng do Hội vận động", "phần", { hint: "Chỉ nhập phần do Hội trực tiếp vận động, trao tặng; phần MTTQ vận động do cán bộ Hội CCB nhập ở mục C" }),
        F("ccb_quaGiaTri", "Giá trị quà", "triệu đồng"),
        F("ccb_ntddMoi", "Nhà \"Nghĩa tình đồng đội\" xây mới", "căn"),
        F("ccb_ntddSua", "Nhà \"Nghĩa tình đồng đội\" sửa chữa", "căn"),
        F("ccb_ntddGT", "Giá trị nhà \"Nghĩa tình đồng đội\"", "triệu đồng"),
        F("ccb_trongCay", "Cây xanh được trồng", "cây"),
        F("ccb_phatHoang", "Phát hoang lộ giới", "km"),
        F("ccb_trongHoa", "Đường được trồng hoa", "km"),
        F("ccb_tuVanSK", "Hội viên được tư vấn, khám sức khỏe", "hội viên"),
        F("ccb_hvDauKy", "Tổng số hội viên đầu kỳ", "hội viên"),
        F("ccb_hvMoi", "Kết nạp hội viên mới", "hội viên"),
        F("ccb_hvChiTieu", "Chỉ tiêu kết nạp hội viên", "hội viên"),
        F("ccb_hvTong", "Tổng số hội viên hiện nay", "hội viên"),
        F("ccb_hvDangVien", "Hội viên là đảng viên", "đảng viên"),
        F("ccb_doiTuong", "Đối tượng tập hợp theo điều lệ", "người", L),
        F("ccb_chiHoi", "Số chi hội", "chi hội"),
        F("ccb_chiHoiTot", "Chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên", "chi hội", L),
        F("ccb_tapHuan", "Lớp tập huấn cán bộ Hội tham dự", "lớp"),
        P("ccb_bhyt", "Tỷ lệ hội viên có bảo hiểm y tế"),
        F("ccb_kyNangSo", "Lượt hội viên được hướng dẫn kỹ năng số", "lượt"),
        F("ccb_giamSat", "Giám sát do Hội chủ trì", "cuộc", { hint: "Không tính vào số giám sát của MTTQ" }),
        F("ccb_gtDang", "Giới thiệu hội viên ưu tú cho Đảng", "hội viên", { hint: "Người dưới 30 tuổi do Đoàn nhập; từ 30 tuổi trở lên do Hội nhập, tránh trùng" }),
        F("ccb_khenTT", "Tập thể được khen thưởng", "tập thể", { hint: "Chỉ nhập khen thưởng của ngành dọc cấp trên hoặc chuyên đề riêng của tổ chức" }),
        F("ccb_khenCN", "Cá nhân được khen thưởng", "cá nhân"),
        TT("ccb_noiBat", "Hoạt động nổi bật khác của Hội (ghi ngắn)"),
        TT("ccb_nhiemVuToi", "Nhiệm vụ trọng tâm kỳ tới của Hội (mỗi dòng một việc)")
      ]},
      { id: "CCB2", ten: "B. Hội Chữ thập đỏ (do cán bộ Hội Cựu chiến binh phụ trách)", fields: [
        F("ctd_hvTong", "Tổng số hội viên Hội Chữ thập đỏ", "hội viên"),
        F("ctd_hvMoi", "Hội viên kết nạp mới", "hội viên"),
        F("ctd_chiHoi", "Số chi hội", "chi hội"),
        F("ctd_quaPhan", "Quà nhân đạo, cứu trợ", "phần"),
        F("ctd_quaGiaTri", "Giá trị quà nhân đạo", "triệu đồng"),
        F("ctd_hienMauDot", "Đợt hiến máu tình nguyện", "đợt"),
        F("ctd_hienMauDV", "Đơn vị máu tiếp nhận", "đơn vị"),
        F("ctd_khamBenh", "Lượt khám bệnh, cấp thuốc miễn phí", "lượt"),
        F("ctd_soCuu", "Lượt tập huấn sơ cấp cứu, phòng chống thiên tai", "lượt"),
        TT("ctd_noiBat", "Hoạt động nổi bật (ghi ngắn)")
      ]},
      { id: "CCB3", mttq: true, ten: "C. Nhiệm vụ MTTQ giao cho cán bộ Hội CCB: an sinh xã hội, Quỹ \"Vì người nghèo\", nhà Đại đoàn kết, sinh kế, đối ngoại nhân dân, quốc phòng - an ninh", fields: [
        F("as_quaPhan", "Quà, học bổng, suất ăn do MTTQ vận động (không tính phần các Hội đã nhập)", "phần"),
        F("as_quaGiaTri", "Giá trị quà do MTTQ vận động", "triệu đồng"),
        F("as_hocBong", "Trong đó: suất học bổng", "suất"),
        T("as_nhaTaiTro", "Doanh nghiệp, tổ chức, nhà hảo tâm tiêu biểu (cách nhau dấu ;)"),
        F("as_nhaMoi", "Nhà Đại đoàn kết, nhà tình thương xây mới", "căn", { hint: "Gồm cả nhà do các Hội vận động; không tính nhà \"Nghĩa tình đồng đội\" (nhập ở mục A)" }),
        F("as_nhaSua", "Nhà Đại đoàn kết sửa chữa", "căn"),
        F("as_nhaGT", "Giá trị hỗ trợ nhà", "triệu đồng"),
        F("as_nhaDangXay", "Nhà đang thi công", "căn"),
        F("as_nhaHoSo", "Hồ sơ đề nghị hỗ trợ nhà", "hồ sơ"),
        T("as_nhaNguon", "Nguồn hỗ trợ nhà (ghi ngắn)"),
        F("as_sinhKe", "Mô hình sinh kế \"3 chung\"", "mô hình"),
        F("as_sinhKeHo", "Hộ được hỗ trợ sinh kế", "hộ"),
        F("as_sinhKeGT", "Giá trị hỗ trợ sinh kế", "triệu đồng"),
        F("as_thoatNgheo", "Hộ nghèo, cận nghèo được giúp vươn lên thoát nghèo", "hộ"),
        F("as_congTrinh", "Công trình dân sinh (cầu, đường) được vận động", "công trình"),
        F("as_congTrinhGT", "Giá trị công trình dân sinh", "triệu đồng"),
        F("as_banDoHo", "Hộ được cập nhật trên \"Bản đồ số an sinh xã hội\"", "hộ"),
        T("as_cuuTro", "Cứu trợ đột xuất (thiên tai, hỏa hoạn) - ghi ngắn"),
        F("dn_ttCuoc", "Tuyên truyền đối ngoại nhân dân, chủ quyền biên giới, biển đảo", "cuộc"),
        F("dn_ttLuot", "Lượt người tham dự", "lượt"),
        F("dn_kieuBao", "Kiều bào hỗ trợ an sinh", "triệu đồng"),
        F("dn_bienDao", "Quà tặng vùng biên giới, biển đảo", "phần"),
        F("dn_bienDaoGT", "Giá trị quà biên giới, biển đảo", "triệu đồng"),
        F("qp_giaoQuan", "Thanh niên nhập ngũ", "thanh niên"),
        F("qp_giaoQuanCT", "Chỉ tiêu giao quân", "thanh niên"),
        F("qp_hauPhuong", "Quà hậu phương quân đội", "phần"),
        F("qp_hauPhuongGT", "Giá trị quà hậu phương quân đội", "triệu đồng"),
        F("qp_taiHoaNhap", "Người được giúp đỡ tái hòa nhập cộng đồng", "người"),
        F("qp_camera", "Camera an ninh hoạt động", "camera"),
        F("qp_moHinhANTT", "Mô hình tự quản về an ninh trật tự", "mô hình"),
        TT("as_noiBat", "Việc nổi bật khác (ghi ngắn)")
      ]}
    ]
  }
];

/* Bảng chỉ tiêu mẫu (lấy theo nhiệm vụ trọng tâm năm 2027 trong Báo cáo số 58) */
var CHI_TIEU_MAU = [
  { ten: "Vận động Quỹ \"Vì người nghèo\"", keHoach: "Từ 20 triệu đồng", ketQua: "", danhGia: "" },
  { ten: "Xây mới, sửa chữa nhà Đại đoàn kết", keHoach: "Ít nhất 05 căn", ketQua: "", danhGia: "" },
  { ten: "Xây dựng mô hình sinh kế", keHoach: "Ít nhất 02 mô hình", ketQua: "", danhGia: "" },
  { ten: "Giúp hộ nghèo, cận nghèo thoát nghèo", keHoach: "Ít nhất 04 hộ", ketQua: "", danhGia: "" },
  { ten: "Chương trình giám sát chuyên đề", keHoach: "01 chương trình", ketQua: "", danhGia: "" },
  { ten: "Hội nghị phản biện xã hội", keHoach: "01 hội nghị", ketQua: "", danhGia: "" },
  { ten: "Hội nghị đối thoại với Nhân dân", keHoach: "01 hội nghị", ketQua: "", danhGia: "" },
  { ten: "Khu dân cư tổ chức Ngày hội Đại đoàn kết toàn dân tộc", keHoach: "100% (09/09 ấp)", ketQua: "", danhGia: "" },
  { ten: "MTTQ và các tổ chức chính trị - xã hội có fanpage hoạt động hiệu quả", keHoach: "100%", ketQua: "", danhGia: "" },
  { ten: "Tỷ lệ quần chúng tham gia các tổ chức chính trị - xã hội", keHoach: "Từ 75%", ketQua: "", danhGia: "" },
  { ten: "Trưởng Ban Công tác Mặt trận được bồi dưỡng", keHoach: "100%", ketQua: "", danhGia: "" },
  { ten: "Ủy ban MTTQ xã hoàn thành tốt nhiệm vụ; trên 85% Ban Công tác Mặt trận hoàn thành tốt nhiệm vụ", keHoach: "Hoàn thành tốt", ketQua: "", danhGia: "" }
];
var DANH_GIA_OPTS = ["Vượt", "Đạt", "Chưa đạt", "Chưa đánh giá"];

/* Tra cứu nhanh */
var FIELD_INDEX = {};
(function () {
  SCHEMA.forEach(function (g) {
    g.sections.forEach(function (s) {
      s.fields.forEach(function (f) {
        f.org = g.id; f.sec = s.id; f.mttq = !!s.mttq; if (s.L) f.L = true;
        FIELD_INDEX[f.k] = f;
      });
    });
  });
})();
function demTruong(orgId) {
  var n = 0; SCHEMA.forEach(function (g) { if (!orgId || g.id === orgId) g.sections.forEach(function (s) { n += s.fields.length; }); });
  return n;
}

/* Loại số liệu khi cộng dồn từ các tháng:
   - TON: số hiện có tại thời điểm báo cáo (lấy tháng gần nhất)
   - MAX: số ấp/đơn vị đã thực hiện (lấy số lớn nhất)
   - DAU: số đầu kỳ (lấy tháng đầu tiên)
   - còn lại: số phát sinh (cộng các tháng) */
var KIEU_TON = ["mt_fanpage", "mt_zaloAp", "mt_vbDienTu", "mt_vnnChiTieu", "mt_bctmtTot",
  "nd_hvChiTieu", "nd_hvTong", "nd_doiTuong", "nd_chiHoi", "nd_chiHoiTot", "nd_hoiPhi", "nd_sinhHoat", "nd_moHinh", "nd_moHinhHa", "nd_quyDuNo", "nd_quyDuNoHo", "nd_utDuNo", "nd_utHo", "nd_utQuaHan", "nd_bhxhChiTieu", "nd_bhyt", "dv_dvkDuyTri",
  "pn_hvChiTieu", "pn_hvTong", "pn_doiTuong", "pn_chiHoi", "pn_chiHoiTot", "pn_toDuyTri", "pn_toDuyTriTV", "pn_utTo", "pn_utDuNo", "pn_utTV", "pn_utQuaHan", "pn_qtdTo", "pn_qtdTV", "pn_qtdTien",
  "nct_hvTong", "nct_chiHoi", "nct_clb", "nct_clbTV", "dc_toGSCD",
  "dt_clbLLT", "dt_cotCan", "dt_xungKich", "dt_xungKichTV", "dt_dvChiTieu", "dt_dvTong", "dt_toChuc", "dt_chiDoanTot", "dt_hlhtnTong", "dt_thanhNien",
  "pt_toHoaKieng", "pt_toHoaKiengTV", "pt_hoGDVH", "pt_toTuQuan", "pt_htx", "pt_tht", "pt_chiToNN", "pt_ocop",
  "ccb_hoNgheo", "ccb_hoCanNgheo", "ccb_utTo", "ccb_utHo", "ccb_utDuNo", "ccb_utQuaHan", "ccb_utKhoanh", "ccb_hvChiTieu", "ccb_hvTong", "ccb_hvDangVien", "ccb_doiTuong", "ccb_chiHoi", "ccb_chiHoiTot", "ccb_bhyt",
  "ctd_hvTong", "ctd_chiHoi", "qp_camera", "qp_moHinhANTT", "qp_giaoQuanCT"];
var KIEU_MAX = ["mt_kienToanBCTMT", "mt_boiDuongTB", "dv_ngheDanAp", "dc_huongUoc", "dc_bauTruongAp", "pt_tuyenDuong", "pt_ngayHoiAp", "pt_congTrinhKDC", "pn_gh0dAp"];
var KIEU_DAU = ["mt_vnnDauKy", "nd_hvDauKy", "pn_hvDauKy", "ccb_hvDauKy", "dt_dvDauKy"];
(function () {
  KIEU_TON.forEach(function (k) { if (FIELD_INDEX[k]) FIELD_INDEX[k].kieu = "ton"; });
  KIEU_MAX.forEach(function (k) { if (FIELD_INDEX[k]) FIELD_INDEX[k].kieu = "max"; });
  KIEU_DAU.forEach(function (k) { if (FIELD_INDEX[k]) FIELD_INDEX[k].kieu = "dau"; });
})();

/* ==========================================================
   ROBOT VIẾT BÁO CÁO - BỘ MÁY SINH VĂN BẢN VÀ TỰ KIỂM TRA
   Nguyên tắc: mọi con số trong báo cáo đều lấy từ ô nhập liệu
   hoặc được tính từ các ô nhập liệu; không lấy số liệu bên ngoài.
   ========================================================== */
var ENGINE = (function () {

  /* ---------------- Tiện ích chung ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var NOPAD = ["%", "triệu đồng", "tỷ đồng", "ha", "km", "m", "m²", "kg", "tấn"];

  function toNum(v) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") return isFinite(v) ? v : null;
    var s = String(v).trim().replace(/\s/g, "");
    if (!s) return null;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
    var n = Number(s);
    return isNaN(n) ? null : n;
  }
  /* Đọc một chuỗi số viết kiểu Việt Nam trong văn bản: 21.090 ; 1.408,2 ; 45,45 ; 05 */
  function parseVN(tok) {
    var t = tok.replace(/[.,]+$/, "");
    if (t.indexOf(",") >= 0) {
      var i = t.lastIndexOf(",");
      return Number(t.slice(0, i).replace(/\./g, "") + "." + t.slice(i + 1).replace(/[.,]/g, ""));
    }
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
    if (t.indexOf(".") >= 0) return Number(t); /* dạng lạ, để kiểm tra báo lỗi */
    return Number(t);
  }
  function fmtNum(n, pad) {
    var neg = n < 0; n = Math.abs(n);
    var r = Math.round(n * 1000) / 1000;
    var parts = String(r).split(".");
    var ip = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    var s = ip + (parts[1] ? "," + parts[1] : "");
    if (pad && !parts[1] && r > 0 && r < 10) s = "0" + s;
    return (neg ? "-" : "") + s;
  }
  function fmtPct(v) {
    var r = Math.round(v * 100) / 100;
    return fmtNum(r, false) + "%";
  }
  function capFirst(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function lowFirst(s) {
    if (!s) return s;
    /* không hạ chữ hoa của tên riêng viết tắt (MTTQ, UBND...) */
    if (/^[A-ZĐ]{2,}/.test(s)) return s;
    if (/^(Nghị quyết|Chỉ thị|Luật|Bộ luật|Quyết định|Kết luận|Hiến pháp|Đảng|Nhà nước|Bác Hồ|Hồ Chí Minh|Chủ tịch Hồ Chí Minh|Đại hội|Mặt trận|Ủy ban|Quốc hội|Chính phủ|Ngày|Tết)(\s|$)/.test(s)) return s;
    return s.charAt(0).toLowerCase() + s.slice(1);
  }
  function clean(s) { return String(s || "").trim().replace(/[\s.;,]+$/g, ""); }
  function andJoin(arr) {
    arr = arr.filter(Boolean);
    if (!arr.length) return "";
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(", ") + " và " + arr[arr.length - 1];
  }
  function lines(s) {
    return String(s || "").split(/\n+/).map(function (x) { return clean(x.replace(/^[-+•*\d.)\s]+/, "")); }).filter(Boolean);
  }

  /* ---------------- Kỳ báo cáo ---------------- */
  var LA_MA = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  function pad2(x) { return (x < 10 ? "0" : "") + x; }
  function kyInfo(ky) {
    var loai = ky.loai, so = Number(ky.so) || 1, nam = Number(ky.nam);
    var o = { loai: loai, so: so, nam: nam, lon: (loai === "6thang" || loai === "9thang" || loai === "nam") };
    if (loai === "thang") {
      o.ten = "tháng " + pad2(so) + " năm " + nam; o.trong = "trong tháng"; o.dai = "Trong tháng";
      var t2 = so === 12 ? 1 : so + 1, n2 = so === 12 ? nam + 1 : nam;
      o.toi = "tháng " + pad2(t2) + " năm " + n2; o.thangToi = [t2]; o.namToi = n2; o.thangCo = [so];
    } else if (loai === "quy") {
      o.ten = "quý " + LA_MA[so] + " năm " + nam; o.trong = "trong quý"; o.dai = "Trong quý";
      var q2 = so === 4 ? 1 : so + 1, nq = so === 4 ? nam + 1 : nam;
      o.toi = "quý " + LA_MA[q2] + " năm " + nq; o.namToi = nq;
      o.thangToi = [q2 * 3 - 2, q2 * 3 - 1, q2 * 3]; o.thangCo = [so * 3 - 2, so * 3 - 1, so * 3];
    } else if (loai === "6thang") {
      o.ten = "6 tháng đầu năm " + nam; o.trong = "trong 6 tháng"; o.dai = "Trong 6 tháng";
      o.toi = "6 tháng cuối năm " + nam; o.thangToi = [7, 8, 9, 10, 11, 12]; o.namToi = nam; o.thangCo = [1, 2, 3, 4, 5, 6];
    } else if (loai === "9thang") {
      o.ten = "9 tháng đầu năm " + nam; o.trong = "trong 9 tháng"; o.dai = "Trong 9 tháng";
      o.toi = "quý IV năm " + nam; o.thangToi = [10, 11, 12]; o.namToi = nam; o.thangCo = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    } else {
      o.loai = "nam"; o.lon = true;
      o.ten = "năm " + nam; o.trong = "trong năm"; o.dai = "Trong năm";
      o.toi = "năm " + (nam + 1); o.thangToi = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; o.namToi = nam + 1;
      o.thangCo = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    }
    return o;
  }

  /* ---------------- Ngữ cảnh viết báo cáo ---------------- */
  function Ctx(data, cfg, ky, opt) {
    this.d = data || {}; this.cfg = cfg; this.ky = ky; this.opt = opt || {};
    this.full = this.opt.doDai !== "gon";
    this.rng = mulberry32(this.opt.seed || 1);
    this.used = {}; this.allowed = {}; this.computed = [];
  }
  Ctx.prototype.allow = function (v, src) {
    var key = String(Math.round(v * 1e6) / 1e6);
    if (!this.allowed[key]) this.allowed[key] = src;
  };
  Ctx.prototype.allowText = function (s, src) {
    var self = this;
    String(s || "").replace(/\d+(?:[.,]\d+)*/g, function (tok) { self.allow(parseVN(tok), src); return tok; });
  };
  Ctx.prototype.raw = function (k) { return this.d[k]; };
  Ctx.prototype.v = function (k) {
    var f = FIELD_INDEX[k], x = this.d[k];
    if (!f) return null;
    if (f.type === "n" || f.type === "p") { var n = toNum(x); if (n !== null) this.used[k] = true; return n; }
    return null;
  };
  Ctx.prototype.has = function (k) { var n = toNum(this.d[k]); return n !== null && n > 0; };
  Ctx.prototype.hasZero = function (k) { var n = toNum(this.d[k]); return n === 0; };
  Ctx.prototype.any = function () { for (var i = 0; i < arguments.length; i++) if (this.has(arguments[i]) || this.hasT(arguments[i])) return true; return false; };
  Ctx.prototype.hasT = function (k) {
    var x = this.d[k];
    if (Array.isArray(x)) return x.length > 0;
    var f = FIELD_INDEX[k];
    if (f && (f.type === "t" || f.type === "tt" || f.type === "s")) return !!clean(x);
    return false;
  };
  /* số kèm đơn vị: "131 cuộc" */
  Ctx.prototype.N = function (k, unit) {
    if (!this.has(k)) return null;
    var f = FIELD_INDEX[k], n = this.v(k), u = unit !== undefined ? unit : f.u;
    var s = fmtNum(n, NOPAD.indexOf(u) < 0);
    this.allow(parseVN(s), f.t);
    if (!u) return s;
    if (u === "%") return s + "%";
    return s + " " + u;
  };
  /* chỉ số, không đơn vị */
  Ctx.prototype.S = function (k) { return this.N(k, ""); };
  /* giá trị tính toán */
  Ctx.prototype.C = function (val, unit, label) {
    if (val === null || val === undefined || isNaN(val)) return null;
    var s;
    if (unit === "%") s = fmtPct(val);
    else s = fmtNum(val, NOPAD.indexOf(unit || "") < 0);
    this.allow(parseVN(s.replace("%", "")), "Tính toán: " + (label || ""));
    this.computed.push({ label: label || "", value: s + (unit && unit !== "%" ? " " + unit : "") });
    if (!unit || unit === "%") return s;
    return s + " " + unit;
  };
  /* tỷ lệ a/b */
  Ctx.prototype.pct = function (a, b, label) {
    if (a === null || b === null || !b) return null;
    return this.C(a / b * 100, "%", label);
  };
  /* "07/06 hội viên" */
  Ctx.prototype.R = function (ka, kb, unit) {
    if (!this.has(ka)) return null;
    var fa = FIELD_INDEX[ka];
    var u = unit !== undefined ? unit : fa.u;
    if (!this.has(kb)) return this.N(ka, u);
    return this.S(ka) + "/" + this.S(kb) + (u ? " " + u : "");
  };
  /* "05/09 ấp" theo số ấp cấu hình */
  Ctx.prototype.RA = function (k, tong, unit) {
    if (!this.has(k)) return null;
    var f = FIELD_INDEX[k], u = unit !== undefined ? unit : f.u;
    var s = fmtNum(tong, true);
    this.allow(tong, "Cấu hình");
    return this.S(k) + "/" + s + (u ? " " + u : "");
  };
  Ctx.prototype.T = function (k) {
    var x = this.d[k];
    if (!this.hasT(k)) return null;
    this.used[k] = true;
    var s = Array.isArray(x) ? x.join(", ") : String(x).split(/\n+/).map(clean).filter(Boolean).join("; ");
    this.allowText(s, "Ô chữ: " + FIELD_INDEX[k].t);
    return s;
  };
  Ctx.prototype.L = function (k) {
    var x = this.d[k];
    if (!Array.isArray(x) || !x.length) return [];
    this.used[k] = true; return x.slice();
  };
  Ctx.prototype.lines = function (k) {
    if (!this.hasT(k)) return [];
    this.used[k] = true;
    var arr = lines(this.d[k]); var self = this;
    arr.forEach(function (s) { self.allowText(s, "Ô chữ: " + FIELD_INDEX[k].t); });
    return arr;
  };
  Ctx.prototype.pick = function (arr) { return arr[Math.floor(this.rng() * arr.length)]; };
  Ctx.prototype.K = function (s) { this.allowText(s, "Mẫu câu cố định"); return s; };
  Ctx.prototype.sum = function (keys) {
    var t = 0, ok = false, self = this;
    keys.forEach(function (k) { var n = toNum(self.d[k]); if (n !== null) { t += n; ok = true; } });
    return ok ? Math.round(t * 1000) / 1000 : null;
  };
  Ctx.prototype.markUsed = function (keys) { var self = this; keys.forEach(function (k) { if (self.hasT(k) || toNum(self.d[k]) !== null) self.used[k] = true; }); };

  /* câu = mở đầu + các vế */
  function cau(lead, parts, sep) {
    parts = parts.filter(Boolean);
    if (!parts.length) return null;
    var s = (lead ? lead + " " : "") + parts.join(sep || "; ");
    s = s.replace(/\s+/g, " ").trim();
    return capFirst(s) + ".";
  }
  function ngoac(parts, sep) { parts = parts.filter(Boolean); return parts.length ? " (" + parts.join(sep || "; ") + ")" : ""; }

  /* ---------------- Dữ liệu các tổ chức dùng chung ---------------- */
  var TO_CHUC = [
    { id: "ND", ten: "Hội Nông dân", hv: "nd" },
    { id: "PN", ten: "Hội Liên hiệp Phụ nữ", hv: "pn" },
    { id: "DT", ten: "Đoàn Thanh niên", hv: "dt" },
    { id: "CCB", ten: "Hội Cựu chiến binh", hv: "ccb" }
  ];

  /* ================= SINH BÁO CÁO ================= */
  function viet(data, cfg, kyIn, opt) {
    var ky = kyInfo(kyIn);
    var c = new Ctx(data, cfg, ky, opt);
    var soAp = Number(cfg.soAp) || 9;
    var xa = cfg.tenXa || "Trường Khánh";
    var B = []; /* các khối văn bản */
    var cntH1 = 0, cntH2 = 0, cntH3 = 0;
    c.allow(ky.nam, "Kỳ báo cáo"); c.allow(ky.namToi, "Kỳ báo cáo"); c.allow(ky.so, "Kỳ báo cáo");
    (ky.thangToi || []).forEach(function (t) { c.allow(t, "Kỳ báo cáo"); });
    c.allow(soAp, "Cấu hình");
    c.allowText(ky.ten + " " + ky.toi, "Kỳ báo cáo");

    function P(text, kind) { if (text) B.push({ t: kind || "p", text: text }); }
    function sec(level, title, fn) {
      var start = B.length, saveH2 = cntH2, saveH3 = cntH3;
      var hIndex = B.length; B.push(null);
      if (level === 1) { cntH2 = 0; } if (level === 2) { cntH3 = 0; }
      fn();
      if (B.length === hIndex + 1) { B.splice(hIndex, 1); cntH2 = saveH2; cntH3 = saveH3; return false; }
      var label;
      if (level === 1) { cntH1++; label = LA_MA[cntH1] + ". " + title.toUpperCase(); }
      else if (level === 2) { cntH2++; label = cntH2 + ". " + title; }
      else { cntH3++; label = String.fromCharCode(96 + cntH3) + ") " + title; }
      B[hIndex] = { t: "h" + level, text: label };
      void start;
      return true;
    }

    /* ---------- Phần đầu ---------- */
    var canCu = c.T("mt_canCu");
    var loaiBC = ky.loai === "nam" ? "Tổng kết" : (ky.lon ? "Sơ kết" : "Kết quả");
    var tieuDe2 = loaiBC + " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten;
    var tieuDe3 = "phương hướng, nhiệm vụ " + ky.toi;
    B.push({ t: "header" });
    B.push({ t: "title", text: "BÁO CÁO" });
    B.push({ t: "subtitle", text: tieuDe2 + ";" });
    B.push({ t: "subtitle", text: tieuDe3 });
    B.push({ t: "rule" });

    var viecBC = "báo cáo " + (ky.loai === "nam" ? "tổng kết" : (ky.lon ? "sơ kết" : "kết quả")) +
      " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + ", phương hướng, nhiệm vụ " + ky.toi + " như sau:";
    if (canCu) {
      var cc = canCu; if (!/^(Thực hiện|Căn cứ|Triển khai)/i.test(cc)) cc = "Thực hiện " + lowFirst(cc);
      P(capFirst(cc) + "; Ban Thường trực Ủy ban MTTQ Việt Nam xã " + viecBC);
    } else {
      P(c.pick([
        "Thực hiện chương trình công tác năm " + ky.nam + ", Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + " " + viecBC,
        "Căn cứ chương trình công tác năm " + ky.nam + " và kết quả triển khai nhiệm vụ, Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + " " + viecBC
      ]));
    }

    /* Tình hình chung */
    (function () {
      var parts = [];
      var sk = c.T("mt_suKien");
      if (sk) parts.push(c.pick([
        capFirst(ky.trong.replace("trong ", "")) + " " + ky.ten.replace(/^(tháng|quý|năm) /, "") + " diễn ra nhiều sự kiện quan trọng: " + lowFirst(sk) + ".",
        capFirst(ky.dai) + ", địa phương tập trung thực hiện nhiều nhiệm vụ quan trọng: " + lowFirst(sk) + "."
      ]).replace(/^(Tháng|Quý|Năm|6 tháng|9 tháng) .*? diễn ra/, function () { return capFirst(ky.ten) + " diễn ra"; }));
      var kk = c.L("mt_khoKhan"); var kk2 = c.T("mt_khoKhanKhac"); if (kk2) kk.push(lowFirst(kk2));
      var dongLuc = c.pick([
        "song được sự lãnh đạo sâu sát của cấp ủy, sự phối hợp của chính quyền và sự đồng thuận của Nhân dân, Mặt trận và các tổ chức chính trị - xã hội đã nỗ lực triển khai các nhiệm vụ trọng tâm",
        "song với sự lãnh đạo, chỉ đạo của cấp ủy, sự phối hợp chặt chẽ của chính quyền, Mặt trận và các tổ chức chính trị - xã hội đã chủ động, tích cực thực hiện các nhiệm vụ được giao",
        "song bám sát sự lãnh đạo của cấp ủy và sự đồng thuận của Nhân dân, Mặt trận và các tổ chức chính trị - xã hội đã tập trung thực hiện các nhiệm vụ trọng tâm"
      ]);
      if (kk.length) parts.push("Dù còn nhiều khó khăn (" + kk.join(", ") + "), " + dongLuc + ".");
      var th = c.T("mt_tinhHinh");
      var qt = c.L("tx_linhVuc").length ? null : null; void qt;
      var vd = c.L("mt_quanTam");
      var s2 = [];
      if (th) s2.push("Tình hình Nhân dân " + lowFirst(th));
      if (vd.length) s2.push(c.pick(["các ý kiến, kiến nghị của Nhân dân tập trung vào ", "Nhân dân quan tâm, kiến nghị chủ yếu về "]) + andJoin(vd) + " đã được tổng hợp, phản ánh đến cấp có thẩm quyền");
      if (s2.length) parts.push(capFirst(s2.join("; ")) + ".");
      var dn = opt && opt.denNgay;
      if (dn) { c.allowText(dn, "Ngày chốt số liệu"); parts.push("(Số liệu tính đến ngày " + dn + ")."); }
      if (parts.length) P(parts.join(" "));
    })();

    if (ky.lon) { B.push({ t: "part", text: "Phần thứ nhất" }); B.push({ t: "parttitle", text: "KẾT QUẢ THỰC HIỆN NHIỆM VỤ " + ky.ten.toUpperCase() }); }

    /* ---------- I. Chỉ đạo, triển khai ---------- */
    sec(1, "Công tác chỉ đạo, hướng dẫn, triển khai", function () {
      var vb = [c.N("mt_keHoach"), c.N("mt_baoCao"), c.has("mt_congVan") ? c.S("mt_congVan") + " công văn, thông báo, hướng dẫn" : null, c.has("mt_toTrinh") ? c.S("mt_toTrinh") + " tờ trình, đề án, phương án" : null].filter(Boolean);
      var hop = [];
      if (c.has("mt_hnCapTren")) hop.push("tham dự " + c.N("mt_hnCapTren") + " của cấp trên" + (c.has("mt_hnCapTrenLuot") ? " với " + c.N("mt_hnCapTrenLuot") + " cán bộ" : ""));
      if (c.has("mt_hopBTT")) hop.push(c.pick(["duy trì ", "tổ chức "]) + c.N("mt_hopBTT") + " họp Ban Thường trực");
      if (c.has("mt_hoiNghiUB")) hop.push("tổ chức " + c.N("mt_hoiNghiUB") + " Ủy ban MTTQ Việt Nam xã");
      if (c.has("mt_giaoBanAp")) hop.push(c.N("mt_giaoBanAp") + " giao ban với Ban Công tác Mặt trận ấp");
      if (c.has("mt_lienTich")) hop.push(c.N("mt_lienTich") + " liên tịch, giao ban khối Mặt trận - đoàn thể để thống nhất hành động");
      var parts = [];
      if (vb.length) parts.push(c.pick(["kịp thời cụ thể hóa các văn bản chỉ đạo của cấp trên, ban hành ", "chủ động cụ thể hóa chỉ đạo của cấp ủy và Mặt trận cấp trên, ban hành "]) + andJoin(vb));
      parts = parts.concat(hop);
      var s = cau(c.pick(["Ban Thường trực", "Ban Thường trực Ủy ban MTTQ Việt Nam xã"]) + (ky.loai === "thang" ? "" : ""), parts);
      var nb = c.T("mt_chiDaoNoiBat");
      if (s && nb) s += " " + capFirst(nb) + ".";
      else if (nb) s = capFirst(nb) + ".";
      P(s);
    });

    /* ---------- II. Kết quả công tác Mặt trận ---------- */
    sec(1, "Kết quả công tác Mặt trận", function () {

      /* 1. Tuyên truyền */
      sec(2, "Công tác tuyên truyền, vận động, tập hợp Nhân dân, phát huy sức mạnh khối đại đoàn kết toàn dân tộc", function () {
        var cuocKeys = ["pt_ttCuoc", "nd_ttCuoc", "pn_ttCuoc", "dt_ttCuoc", "ccb_ttCuoc"];
        var luotKeys = ["pt_ttLuot", "nd_ttLuot", "pn_ttLuot", "dt_ttLuot", "ccb_ttLuot"];
        var tc = c.sum(cuocKeys), tl = c.sum(luotKeys);
        var lead = c.pick([
          "Mặt trận và các tổ chức chính trị - xã hội tuyên truyền chủ trương, đường lối của Đảng, chính sách, pháp luật của Nhà nước, nhiệm vụ phát triển kinh tế - xã hội, quốc phòng - an ninh của địa phương qua hội nghị, sinh hoạt khu dân cư, chi, tổ hội và mạng xã hội.",
          "Công tác tuyên truyền được Mặt trận và các tổ chức chính trị - xã hội thực hiện thường xuyên bằng nhiều hình thức phù hợp như hội nghị, sinh hoạt khu dân cư, chi, tổ hội và mạng xã hội, tập trung vào chủ trương, đường lối của Đảng, chính sách, pháp luật của Nhà nước và nhiệm vụ chính trị của địa phương.",
          "Bám sát nhiệm vụ chính trị của địa phương, Mặt trận và các tổ chức chính trị - xã hội đẩy mạnh tuyên truyền chủ trương, đường lối của Đảng, chính sách, pháp luật của Nhà nước thông qua hội nghị, sinh hoạt khu dân cư, chi, tổ hội và mạng xã hội."
        ]);
        var chude = c.T("pt_ttChuDe");
        var p = [];
        if (tc) {
          var tr = "";
          if (c.full && c.has("pt_ttCuoc")) tr = " (trong đó Mặt trận, Ban Công tác Mặt trận ấp tổ chức " + c.N("pt_ttCuoc") + (c.has("pt_ttLuot") ? ", " + c.N("pt_ttLuot") : "") + ")";
          else if (c.full) c.markUsed([]);
          p.push(capFirst(ky.trong) + " tổ chức, phối hợp tổ chức " + c.C(tc, "cuộc", "Tổng số cuộc tuyên truyền của MTTQ và 4 tổ chức (gồm chủ trì và phối hợp)") + (tl ? " với " + c.C(tl, "lượt người tham dự", "Tổng lượt người dự tuyên truyền") : "") + tr + (chude ? ", trọng tâm là " + lowFirst(chude) : "") + ".");
        } else if (chude) p.push("Nội dung tuyên truyền trọng tâm " + ky.trong + " là " + lowFirst(chude) + ".");
        var mang = [];
        if (c.has("mt_tinBai")) mang.push("đăng tải " + c.N("mt_tinBai") + ", video, infographic" + (c.has("mt_luotXem") ? " với " + c.N("mt_luotXem") + " xem, tương tác" : ""));
        if (c.has("mt_zaloAp")) mang.push("duy trì cập nhật thông tin trên " + c.N("mt_zaloAp") + " Zalo ấp");
        if (mang.length) p.push(capFirst(mang.join("; ")) + ".");
        if (p.length) P(lead + " " + p.join(" "));

        var q = [];
        if (c.any("dc_uyTin", "dc_leHoi", "dc_dtgNoiBat")) {
          var x = [];
          if (c.has("dc_uyTin")) x.push("thăm hỏi, gặp gỡ " + c.N("dc_uyTin") + " người có uy tín, chức sắc, chức việc tôn giáo");
          if (c.has("dc_leHoi")) x.push("thăm, chúc mừng cơ sở thờ tự, lễ trọng tôn giáo " + c.N("dc_leHoi"));
          var nbt = c.T("dc_dtgNoiBat"); if (nbt) x.push(lowFirst(nbt));
          q.push("Phát huy vai trò người tiêu biểu, người có uy tín trong đồng bào dân tộc, tôn giáo: " + x.join("; ") + ".");
        }
        var pb = [];
        if (c.has("pt_phanBac")) pb.push(c.N("pt_phanBac") + " tin, bài, hoạt động đấu tranh phản bác quan điểm sai trái, thù địch");
        var ll = [];
        if (c.has("dt_clbLLT")) ll.push("Câu lạc bộ Lý luận trẻ của Đoàn Thanh niên");
        if (c.has("ccb_nq35")) ll.push("việc thực hiện Nghị quyết số " + c.K("35") + "-NQ/TW trong Hội Cựu chiến binh");
        if (pb.length || ll.length) {
          var s = "Chú trọng bảo vệ nền tảng tư tưởng của Đảng" + (pb.length ? " với " + pb[0] : "") + (ll.length ? ", phát huy " + andJoin(ll) : "") + ".";
          q.push(s);
        }
        if (c.has("dv_bcTinhHinh")) q.push("Thực hiện " + c.N("dv_bcTinhHinh") + " tình hình Nhân dân, dư luận xã hội gửi cấp ủy và Mặt trận cấp trên.");
        if (q.length) {
          q.push(c.pick([
            "Qua đó, sự đồng thuận xã hội được củng cố, Nhân dân tin tưởng, tích cực tham gia các phong trào thi đua của địa phương.",
            "Qua đó góp phần củng cố niềm tin, sự đồng thuận của Nhân dân đối với cấp ủy, chính quyền.",
            "Qua đó, khối đại đoàn kết toàn dân tộc tiếp tục được củng cố, tăng cường."
          ]));
          P(q.join(" "));
        }
      });

      /* 2. Giám sát, phản biện, dân chủ */
      sec(2, "Công tác giám sát, phản biện xã hội, thực hiện dân chủ, tham gia xây dựng Đảng, chính quyền", function () {
        sec(3, "Giám sát, phản biện xã hội", function () {
          var orgGS = [["Hội Nông dân", "nd_giamSat"], ["Hội Liên hiệp Phụ nữ", "pn_giamSat"], ["Đoàn Thanh niên", "dt_giamSat"], ["Hội Cựu chiến binh", "ccb_giamSat"]];
          var tongGS = c.sum(["gs_tong", "nd_giamSat", "pn_giamSat", "dt_giamSat", "ccb_giamSat"]);
          var ct = [];
          if (c.has("gs_tong")) ct.push("Mặt trận chủ trì, phối hợp " + c.N("gs_tong") + (c.has("gs_chuTri") ? ", trong đó chủ trì " + c.N("gs_chuTri") : ""));
          orgGS.forEach(function (o) { if (c.has(o[1])) ct.push(o[0] + " " + c.N(o[1])); });
          var nd = c.L("gs_noiDung");
          var s1 = [];
          if (tongGS) s1.push(capFirst(ky.trong) + " tổ chức " + c.C(tongGS, "cuộc giám sát", "Tổng số cuộc giám sát (MTTQ + các tổ chức)") + (ct.length > 1 || c.has("gs_chuTri") ? ngoac(ct) : "") + (nd.length ? " về " + andJoin(nd) : ""));
          if (c.has("gs_kn")) {
            var tl = c.has("gs_knGQ") ? c.pct(c.v("gs_knGQ"), c.v("gs_kn"), "Tỷ lệ kiến nghị sau giám sát được giải quyết") : null;
            s1.push("qua giám sát kiến nghị " + c.N("gs_kn") + (c.has("gs_knGQ") ? ", đã được giải quyết " + c.N("gs_knGQ") + " (đạt " + tl + ")" : ""));
          }
          var lead = c.pick([
            "Mặt trận và các tổ chức chính trị - xã hội triển khai giám sát, phản biện xã hội theo quy định.",
            "Công tác giám sát được Mặt trận và các tổ chức chính trị - xã hội thực hiện theo kế hoạch, đúng quy định.",
            "Mặt trận và các tổ chức chính trị - xã hội chủ động lựa chọn nội dung giám sát sát với những vấn đề Nhân dân quan tâm."
          ]);
          var para = s1.length ? lead + " " + capFirst(s1.join("; ")) + "." : "";
          var bt = [];
          if (c.has("dc_ttndGS")) bt.push("Ban Thanh tra nhân dân giám sát " + c.N("dc_ttndGS") + (c.has("dc_ttndKN") ? ", kiến nghị " + c.N("dc_ttndKN") : ""));
          if (c.has("dc_gsdtCT")) bt.push("Ban Giám sát đầu tư của cộng đồng giám sát " + c.N("dc_gsdtCT"));
          if (c.has("dc_toGSCD")) bt.push("duy trì " + c.N("dc_toGSCD") + " giám sát cộng đồng ở khu dân cư");
          if (bt.length) para += (para ? " " : "") + capFirst(bt.join("; ")) + ".";
          var pbs = [];
          if (c.has("gs_pbHN")) pbs.push("tổ chức " + c.N("gs_pbHN") + " phản biện xã hội");
          if (c.has("gs_gopYVB")) pbs.push("góp ý " + c.N("gs_gopYVB") + " dự thảo");
          if (pbs.length) para += (para ? " " : "") + "Phản biện xã hội " + (c.has("gs_pbHN") ? "được thực hiện qua hội nghị và bằng văn bản: " : "chủ yếu thông qua góp ý tại các cuộc họp và bằng văn bản: ") + pbs.join("; ") + ".";
          var nb = c.T("gs_noiBat"); if (nb) para += (para ? " " : "") + capFirst(nb) + ".";
          P(para);
        });

        sec(3, "Tiếp xúc cử tri, đối thoại với Nhân dân", function () {
          var s = [];
          if (c.has("tx_cuoc")) {
            var lv = c.L("tx_linhVuc");
            var a = "phối hợp tổ chức " + c.N("tx_cuoc") + " tiếp xúc cử tri" + (c.has("tx_luot") ? " với " + c.N("tx_luot") + " cử tri tham dự" : "");
            if (c.has("tx_yKien")) a += ", tổng hợp " + c.N("tx_yKien") + ", kiến nghị" + (lv.length ? " tập trung vào " + andJoin(lv) : "");
            s.push(a);
          } else if (c.has("tx_yKien")) s.push("tổng hợp " + c.N("tx_yKien") + ", kiến nghị của cử tri");
          var gt = [];
          if (c.has("tx_giaiTrinh")) gt.push("giải trình ngay tại hội nghị " + c.N("tx_giaiTrinh"));
          if (c.has("tx_chuyen")) gt.push("chuyển cấp có thẩm quyền " + c.N("tx_chuyen"));
          if (gt.length) s.push(gt.join(", "));
          if (c.has("tx_daTL")) s.push("đến nay đã có " + c.N("tx_daTL") + " được trả lời, giải quyết" + (c.has("tx_yKien") ? " (đạt " + c.pct(c.v("tx_daTL"), c.v("tx_yKien"), "Tỷ lệ kiến nghị cử tri được trả lời") + ")" : ""));
          var p1 = s.length ? c.pick(["Công tác phối hợp tiếp xúc cử tri được tổ chức nghiêm túc, dân chủ, công khai. ", "Mặt trận phối hợp chặt chẽ với Thường trực Hội đồng nhân dân xã trong công tác tiếp xúc cử tri. "]) + capFirst(s.join("; ")) + "." : "";
          var d = [];
          if (c.has("dv_doiThoai")) d.push("phối hợp tổ chức " + c.N("dv_doiThoai") + " đối thoại, diễn đàn lắng nghe ý kiến Nhân dân" + (c.has("dv_doiThoaiLuot") ? " với " + c.N("dv_doiThoaiLuot") + " tham dự" : ""));
          if (c.has("dv_ngheDanAp")) d.push(c.RA("dv_ngheDanAp", soAp) + " tổ chức \"Tháng nghe dân nói\"" + (c.has("dv_ngheDanLuot") ? " với " + c.N("dv_ngheDanLuot") + " tham dự" : ""));
          if (c.has("gs_haiLong")) d.push("lấy " + c.N("gs_haiLong") + " khảo sát sự hài lòng của Nhân dân đối với chất lượng phục vụ của chính quyền xã");
          var p2 = d.length ? capFirst(d.join("; ")) + "; " + c.pick(["lãnh đạo xã và các phòng, ban chuyên môn trực tiếp tiếp thu, trả lời các ý kiến, kiến nghị của Nhân dân.", "qua đó, nhiều khó khăn, vướng mắc của Nhân dân được lắng nghe, giải đáp."]) : "";
          P([p1, p2].filter(Boolean).join(" "));
        });

        sec(3, "Thực hiện dân chủ ở cơ sở, tiếp công dân, giải quyết đơn thư, hòa giải", function () {
          var a = [];
          if (c.has("dc_huongUoc")) a.push("hướng dẫn " + c.RA("dc_huongUoc", soAp) + " rà soát, thực hiện hương ước, quy ước");
          if (c.has("dc_hnND")) a.push("tổ chức " + c.N("dc_hnND") + " hội nghị Nhân dân, hội nghị thực hiện dân chủ ở cơ sở");
          if (c.has("dc_homThu")) a.push("tiếp nhận " + c.N("dc_homThu") + " qua hòm thư góp ý, kênh phản ánh số");
          if (c.has("dc_bauTruongAp")) a.push(c.RA("dc_bauTruongAp", soAp) + " tổ chức bầu Trưởng ấp");
          var p = a.length ? c.pick(["Việc thực hành dân chủ ở cơ sở được triển khai: ", "Quy chế dân chủ ở cơ sở được thực hiện nghiêm túc: "]) + a.join("; ") + "." : "";
          var b = [];
          if (c.has("dc_tiepDan")) b.push("tiếp " + c.N("dc_tiepDan") + " công dân tại trụ sở Ủy ban MTTQ Việt Nam xã");
          if (c.has("dc_tiepDanPH")) b.push("phối hợp tiếp công dân với Chủ tịch Ủy ban nhân dân xã " + c.N("dc_tiepDanPH"));
          if (c.has("dc_donNhan")) {
            var x = "tiếp nhận " + c.N("dc_donNhan") + " khiếu nại, tố cáo, kiến nghị, phản ánh";
            var y = [];
            if (c.has("dc_donChuyen")) y.push("đã chuyển cơ quan có thẩm quyền " + c.N("dc_donChuyen"));
            if (c.has("dc_donGQ")) y.push("đã được giải quyết " + c.N("dc_donGQ"));
            b.push(x + (y.length ? ", " + y.join(", ") : ""));
          } else if (c.hasZero("dc_donNhan")) { c.v("dc_donNhan"); b.push("không tiếp nhận đơn thư khiếu nại, tố cáo"); }
          if (b.length) p += (p ? " " : "") + "Mặt trận " + b.join("; ") + ".";
          if (c.has("dc_hgVu")) {
            p += (p ? " " : "") + "Ban Công tác Mặt trận các ấp phối hợp hòa giải " + c.N("dc_hgVu") + " việc" + (c.has("dc_hgThanh") ? ", hòa giải thành " + c.N("dc_hgThanh") + " (đạt " + c.pct(c.v("dc_hgThanh"), c.v("dc_hgVu"), "Tỷ lệ hòa giải thành ở cơ sở") + ")" : "") + ".";
          }
          var nb = c.T("dc_noiBat"); if (nb) p += (p ? " " : "") + capFirst(nb) + ".";
          P(p);
        });

        sec(3, "Tham gia xây dựng Đảng, chính quyền", function () {
          var p = [];
          if (c.has("gs_gopYDang")) p.push(c.pick(["Tham gia góp ý xây dựng Đảng, chính quyền, đảng viên với ", "Thực hiện góp ý xây dựng Đảng, chính quyền và đảng viên với "]) + c.N("gs_gopYDang") + " góp ý.");
          var gt = [["Hội Nông dân", "nd_gtDang"], ["Hội Liên hiệp Phụ nữ", "pn_gtDang"], ["Đoàn Thanh niên", "dt_gtDang"], ["Hội Cựu chiến binh", "ccb_gtDang"]];
          var tong = c.sum(gt.map(function (x) { return x[1]; }));
          if (tong) {
            var ds = gt.filter(function (x) { return c.has(x[1]); }).map(function (x) { return x[0] + " " + c.S(x[1]); });
            p.push("Các tổ chức chính trị - xã hội giới thiệu " + c.C(tong, "đoàn viên, hội viên", "Tổng số giới thiệu cho Đảng") + " ưu tú cho Đảng xem xét kết nạp" + (c.full && ds.length > 1 ? " (" + ds.join("; ") + ")" : "") + (c.has("dt_ketNapDang") ? "; " + c.N("dt_ketNapDang") + " đã được kết nạp Đảng" : "") + ".");
          }
          if (p.length) P(p.join(" "));
        });
      });

      /* 3. Các cuộc vận động, phong trào */
      sec(2, "Thực hiện các cuộc vận động, phong trào thi đua yêu nước", function () {
        sec(3, "Cuộc vận động \"Toàn dân đoàn kết xây dựng nông thôn mới, đô thị văn minh\" và công tác an sinh xã hội", function () {
          var qua = [["Mặt trận", "as_quaPhan", "as_quaGiaTri"], ["Hội Nông dân", "nd_quaPhan", "nd_quaGiaTri"], ["Hội Liên hiệp Phụ nữ", "pn_quaPhan", "pn_quaGiaTri"], ["Đoàn Thanh niên", "dt_quaPhan", "dt_quaGiaTri"], ["Hội Cựu chiến binh", "ccb_quaPhan", "ccb_quaGiaTri"]];
          var tp = c.sum(qua.map(function (x) { return x[1]; })), tg = c.sum(qua.map(function (x) { return x[2]; }));
          var tt = c.T("as_nhaTaiTro");
          if (tp || tg) {
            var ds = qua.filter(function (x) { return c.has(x[1]) || c.has(x[2]); }).map(function (x) {
              return x[0] + " " + [c.N(x[1]), c.N(x[2])].filter(Boolean).join(", ") + (x[0] === "Mặt trận" && c.has("as_hocBong") ? ", trong đó " + c.N("as_hocBong") + " học bổng" : "");
            });
            var s = c.pick([
              "Mặt trận và các tổ chức chính trị - xã hội vận động các nhà hảo tâm, doanh nghiệp chung tay chăm lo an sinh xã hội",
              "Phát huy truyền thống “tương thân tương ái”, Mặt trận và các tổ chức chính trị - xã hội vận động các tổ chức, cá nhân, doanh nghiệp chăm lo cho người nghèo, người có hoàn cảnh khó khăn",
              "Công tác an sinh xã hội tiếp tục được Mặt trận và các tổ chức chính trị - xã hội quan tâm thực hiện"
            ]) + (tt ? " (tiêu biểu: " + tt + ")" : "") + ", trao tặng " + (tp ? c.C(tp, "phần quà, suất học bổng, suất ăn", "Tổng số phần quà an sinh") : "quà") + (tg ? " trị giá " + c.C(tg, "triệu đồng", "Tổng giá trị quà an sinh") : "") + " cho hộ nghèo, cận nghèo, gia đình chính sách, hộ khó khăn" + (c.full && ds.length > 1 ? " (" + ds.join("; ") + ")" : "") + ".";
            if (!(c.full && ds.length > 1)) c.markUsed(["as_quaPhan", "as_quaGiaTri", "nd_quaPhan", "nd_quaGiaTri", "pn_quaPhan", "pn_quaGiaTri", "dt_quaPhan", "dt_quaGiaTri", "ccb_quaPhan", "ccb_quaGiaTri", "as_hocBong"]);
            P(s);
          } else if (tt) P("Vận động các nhà hảo tâm, doanh nghiệp chung tay chăm lo an sinh xã hội, tiêu biểu: " + tt + ".");

          var nhaMoi = c.sum(["as_nhaMoi", "ccb_ntddMoi"]), nhaSua = c.sum(["as_nhaSua", "ccb_ntddSua"]), nhaGT = c.sum(["as_nhaGT", "ccb_ntddGT"]);
          var n = [];
          if (nhaMoi || nhaSua) {
            var x = [];
            if (nhaMoi) x.push("xây mới " + c.C(nhaMoi, "căn", "Tổng nhà xây mới (Đại đoàn kết + Nghĩa tình đồng đội)"));
            if (nhaSua) x.push("sửa chữa " + c.C(nhaSua, "căn", "Tổng nhà sửa chữa"));
            var ccbN = [];
            if (c.has("ccb_ntddMoi")) ccbN.push("xây mới " + c.N("ccb_ntddMoi"));
            if (c.has("ccb_ntddSua")) ccbN.push("sửa chữa " + c.N("ccb_ntddSua"));
            var nguon = c.T("as_nhaNguon");
            n.push(c.pick(["Hưởng ứng phong trào chung tay xóa nhà tạm, nhà dột nát, hỗ trợ ", "Vận động hỗ trợ "]) + x.join(", ") + " nhà" + (nhaGT ? " với tổng trị giá " + c.C(nhaGT, "triệu đồng", "Tổng giá trị hỗ trợ nhà") : "") +
              (ccbN.length && (c.has("as_nhaMoi") || c.has("as_nhaSua")) ? " (trong đó Hội Cựu chiến binh " + ccbN.join(", ") + " nhà “Nghĩa tình đồng đội”)" : (ccbN.length ? " “Nghĩa tình đồng đội” do Hội Cựu chiến binh vận động" : "")) +
              (nguon ? "; nguồn hỗ trợ: " + nguon : ""));
            if (ccbN.length && (c.has("as_nhaMoi") || c.has("as_nhaSua"))) { /* đã ghi */ }
            c.markUsed(["as_nhaMoi", "as_nhaSua", "as_nhaGT", "ccb_ntddMoi", "ccb_ntddSua", "ccb_ntddGT"]);
          }
          if (c.has("as_nhaDangXay")) n.push(c.N("as_nhaDangXay") + " đang thi công");
          if (c.has("as_nhaHoSo")) n.push("khảo sát, lập " + c.N("as_nhaHoSo") + " đề nghị hỗ trợ");
          var sk = [];
          if (c.has("as_sinhKe")) sk.push("xây dựng " + c.N("as_sinhKe") + " sinh kế “3 chung”" + (c.has("as_sinhKeHo") ? ", hỗ trợ " + c.N("as_sinhKeHo") : "") + (c.has("as_sinhKeGT") ? " với tổng giá trị " + c.N("as_sinhKeGT") : ""));
          else if (c.has("as_sinhKeHo")) sk.push("hỗ trợ sinh kế cho " + c.N("as_sinhKeHo") + (c.has("as_sinhKeGT") ? " với tổng giá trị " + c.N("as_sinhKeGT") : ""));
          if (c.has("as_thoatNgheo")) sk.push("giúp " + c.N("as_thoatNgheo") + " nghèo, cận nghèo vươn lên thoát nghèo");
          if (c.has("as_congTrinh")) sk.push("vận động xây dựng " + c.N("as_congTrinh") + " dân sinh" + (c.has("as_congTrinhGT") ? " trị giá " + c.N("as_congTrinhGT") : ""));
          var nl = c.sum(["as_quaGiaTri", "nd_quaGiaTri", "pn_quaGiaTri", "dt_quaGiaTri", "ccb_quaGiaTri", "as_nhaGT", "ccb_ntddGT", "as_sinhKeGT", "as_congTrinhGT"]);
          var p2 = [];
          if (n.length) p2.push(capFirst(n.join("; ")) + ".");
          if (sk.length) p2.push(capFirst(sk.join("; ")) + ".");
          if (nl && (n.length || sk.length)) p2.push("Tổng nguồn lực xã hội vận động cho công tác an sinh " + ky.trong + " đạt " + c.C(nl, "triệu đồng", "Tổng nguồn lực an sinh = quà + nhà + sinh kế + công trình dân sinh") + " (chưa tính Quỹ “Vì người nghèo”).");
          if (c.has("as_banDoHo")) p2.push("Cập nhật thông tin " + c.N("as_banDoHo") + " trên “Bản đồ số an sinh xã hội” phục vụ theo dõi, hỗ trợ kịp thời.");
          var ct = c.T("as_cuuTro"); if (ct) p2.push("Công tác cứu trợ đột xuất: " + lowFirst(ct) + ".");
          if (p2.length) P(p2.join(" "));

          /* Quỹ Vì người nghèo */
          if (c.any("mt_vnnDauKy", "mt_vnnVanDong", "mt_vnnChi")) {
            var dk = c.v("mt_vnnDauKy") || 0, vd = c.v("mt_vnnVanDong") || 0, chi = c.v("mt_vnnChi") || 0;
            var q = [];
            if (c.has("mt_vnnDauKy")) q.push("số dư đầu kỳ " + c.N("mt_vnnDauKy"));
            if (c.has("mt_vnnVanDong")) q.push(ky.trong + " vận động được " + c.N("mt_vnnVanDong") + (c.has("mt_vnnChiTieu") ? " (đạt " + c.pct(vd, c.v("mt_vnnChiTieu"), "Tỷ lệ vận động Quỹ so chỉ tiêu") + " chỉ tiêu " + c.N("mt_vnnChiTieu") + ")" : ""));
            var cnd = c.T("mt_vnnChiND");
            if (c.has("mt_vnnChi")) q.push("đã chi " + c.N("mt_vnnChi") + (cnd ? " để " + lowFirst(cnd) : ""));
            else if (cnd) q.push("chi " + lowFirst(cnd));
            q.push("số dư hiện còn " + c.C(dk + vd - chi, "triệu đồng", "Số dư Quỹ = đầu kỳ + vận động - chi"));
            P("Quỹ “Vì người nghèo”: " + q.join("; ") + ".");
          }
          if (c.any("mt_ctVanDong", "mt_ctChi")) {
            var r = [];
            if (c.has("mt_ctVanDong")) r.push("vận động " + c.N("mt_ctVanDong"));
            if (c.has("mt_ctChi")) r.push("chi hỗ trợ " + c.N("mt_ctChi"));
            P("Quỹ cứu trợ " + ky.trong + " " + r.join(", ") + ".");
          }

          /* Môi trường, nông thôn mới */
          var m = [];
          if (c.has("pt_vsmtCuoc")) m.push("ra quân vệ sinh môi trường " + c.N("pt_vsmtCuoc") + (c.has("pt_vsmtLuot") ? ", " + c.N("pt_vsmtLuot") + " người" : ""));
          if (c.has("pt_phatQuang")) m.push("phát quang, trồng hoa trên " + c.N("pt_phatQuang") + " đường");
          if (c.has("pt_cayHoa")) m.push("trồng " + c.N("pt_cayHoa") + " xanh, cây hoa");
          if (c.has("pt_toHoaKieng")) m.push("duy trì " + c.N("pt_toHoaKieng") + " chăm sóc hoa kiểng" + (c.has("pt_toHoaKiengTV") ? " (" + c.N("pt_toHoaKiengTV") + ")" : ""));
          if (c.has("pt_tuyenDuong")) m.push(c.RA("pt_tuyenDuong", soAp) + " có tuyến đường “Sáng - xanh - sạch - đẹp - an toàn” do Mặt trận, đoàn thể nhận chăm sóc");
          if (m.length) P(c.pick(["Phong trào xây dựng cảnh quan môi trường “Sáng - xanh - sạch - đẹp - an toàn” được duy trì: ", "Phong trào bảo vệ môi trường, xây dựng cảnh quan “Sáng - xanh - sạch - đẹp - an toàn” tiếp tục lan tỏa: "]) + m.join("; ") + ".");
          var g = [];
          if (c.has("pt_dongGopNTM")) g.push(c.N("pt_dongGopNTM"));
          if (c.has("pt_ngayCong")) g.push(c.N("pt_ngayCong"));
          if (c.has("pt_hienDat")) g.push("hiến " + c.N("pt_hienDat") + " đất");
          if (g.length) P("Nhân dân tích cực tham gia xây dựng nông thôn mới, đóng góp " + g.join(", ") + ".");
        });

        sec(3, "Phong trào \"Đoàn kết sáng tạo\", \"Dân vận khéo\" và phong trào thi đua", function () {
          var a = [];
          if (c.has("pt_htx")) a.push(c.N("pt_htx"));
          if (c.has("pt_tht")) a.push(c.N("pt_tht"));
          if (c.has("pt_chiToNN")) a.push(c.N("pt_chiToNN") + " nghề nghiệp");
          var s = [];
          if (a.length || c.has("pt_ocop")) s.push("Phong trào “Đoàn kết sáng tạo” khơi dậy tinh thần ứng dụng khoa học kỹ thuật, phát triển kinh tế tập thể" + (a.length ? ": toàn xã có " + andJoin(a) : "") + (c.has("pt_ocop") ? (a.length ? "; " : ": ") + c.N("pt_ocop") + " đạt OCOP " + c.K("từ 3 sao") : "") + ".");
          var dv = [];
          if (c.has("dv_dvkDuyTri")) dv.push("duy trì " + c.N("dv_dvkDuyTri"));
          if (c.has("dv_dvkMoi")) dv.push("xây dựng mới " + c.N("dv_dvkMoi"));
          var ten = c.T("dv_dvkTen");
          if (dv.length || ten) s.push("Các mô hình “Dân vận khéo” được " + (dv.length ? dv.join(", ") : "duy trì, nhân rộng") + (ten ? ", tiêu biểu như: " + ten.split(/\s*;\s*/).map(function (t) { return t.replace(/^"|"$/g, ""); }).map(function (t) { return /^“/.test(t) ? t : "“" + t + "”"; }).join(", ") : "") + ".");
          var td = [];
          if (c.has("pt_thiDua")) td.push("phát động, sơ kết, tổng kết " + c.N("pt_thiDua") + " thi đua");
          if (c.has("pt_dienHinh")) td.push("biểu dương " + c.N("pt_dienHinh") + " tiên tiến");
          if (td.length) s.push(capFirst(td.join(", ")) + ".");
          var nbp = c.T("pt_noiBat"); if (nbp) s.push(capFirst(nbp) + ".");
          if (s.length) P(s.join(" "));
        });

        sec(3, "Cuộc vận động \"Người Việt Nam ưu tiên dùng hàng Việt Nam\", phong trào \"Bình dân học vụ số\"", function () {
          var s = [];
          if (c.has("pt_hvnCuoc") || c.has("pt_hvnMuaSam")) {
            var a = [];
            if (c.has("pt_hvnCuoc")) a.push("tổ chức " + c.N("pt_hvnCuoc") + " tuyên truyền" + (c.has("pt_hvnLuot") ? " với " + c.N("pt_hvnLuot") + " người" : ""));
            if (c.has("pt_hvnMuaSam")) a.push("thu hút " + c.N("pt_hvnMuaSam") + " mua sắm hàng Việt");
            s.push("Cuộc vận động “Người Việt Nam ưu tiên dùng hàng Việt Nam” " + a.join(", ") + ".");
          }
          var b = [];
          if (c.has("pt_bdhvsCuoc")) b.push("tổ chức " + c.N("pt_bdhvsCuoc") + " hướng dẫn" + (c.has("pt_bdhvsLuot") ? " với " + c.N("pt_bdhvsLuot") + " người tham gia" : ""));
          else if (c.has("pt_bdhvsLuot")) b.push("hướng dẫn kỹ năng số cho " + c.N("pt_bdhvsLuot") + " người");
          var o = [];
          if (c.has("dt_kyNangSo")) o.push("Đoàn Thanh niên hỗ trợ " + c.N("dt_kyNangSo") + " kỹ năng số, kích hoạt VNeID" + (c.has("dt_kyNangSoTN") ? ", " + c.S("dt_kyNangSoTN") + " thanh thiếu nhi được nâng cao kỹ năng số" : ""));
          else if (c.has("dt_kyNangSoTN")) o.push("Đoàn Thanh niên giúp " + c.S("dt_kyNangSoTN") + " thanh thiếu nhi nâng cao kỹ năng số");
          if (c.has("nd_kyNangSo")) o.push("Hội Nông dân hướng dẫn " + c.N("nd_kyNangSo") + " cài đặt, sử dụng ứng dụng");
          if (c.has("pn_kyNangSo")) o.push("Hội Liên hiệp Phụ nữ hỗ trợ " + c.N("pn_kyNangSo") + " hội viên");
          if (c.has("ccb_kyNangSo")) o.push("Hội Cựu chiến binh hỗ trợ " + c.N("ccb_kyNangSo") + " hội viên");
          if (b.length || o.length) s.push("Phong trào “Bình dân học vụ số”" + (b.length ? " " + b.join(", ") : " được các tổ chức tích cực hưởng ứng") + (o.length ? (b.length ? "; " : ": ") + o.join("; ") : "") + ".");
          if (s.length) P(s.join(" "));
        });

        sec(3, "Phong trào \"Toàn dân bảo vệ an ninh Tổ quốc\", công tác quốc phòng", function () {
          var a = [];
          if (c.has("qp_giaoQuan")) a.push("phối hợp giao quân " + c.R("qp_giaoQuan", "qp_giaoQuanCT") + (c.has("qp_giaoQuanCT") ? " (đạt " + c.pct(c.v("qp_giaoQuan"), c.v("qp_giaoQuanCT"), "Tỷ lệ giao quân") + ")" : ""));
          if (c.has("qp_hauPhuong")) a.push("tặng " + c.N("qp_hauPhuong") + " quà hậu phương quân đội" + (c.has("qp_hauPhuongGT") ? " (" + c.N("qp_hauPhuongGT") + ")" : ""));
          if (c.has("qp_taiHoaNhap")) a.push("giúp đỡ " + c.N("qp_taiHoaNhap") + " tái hòa nhập cộng đồng");
          if (c.has("qp_moHinhANTT")) a.push("duy trì " + c.N("qp_moHinhANTT") + " tự quản về an ninh trật tự");
          if (c.has("qp_camera")) a.push(c.N("qp_camera") + " an ninh hoạt động trên các tuyến đường");
          var b = [];
          if (c.has("ccb_tuanTra")) b.push("Hội Cựu chiến binh tuần tra " + c.N("ccb_tuanTra") + (c.has("ccb_tuanTraLuot") ? " (" + c.N("ccb_tuanTraLuot") + ")" : "") + (c.has("ccb_camHoa") ? ", giáo dục, cảm hóa " + c.N("ccb_camHoa") : "") + (c.has("ccb_nguonTin") ? ", cung cấp " + c.N("ccb_nguonTin") + " có giá trị" : ""));
          else { if (c.has("ccb_camHoa")) b.push("Hội Cựu chiến binh giáo dục, cảm hóa " + c.N("ccb_camHoa")); if (c.has("ccb_nguonTin")) b.push("cung cấp " + c.N("ccb_nguonTin") + " có giá trị"); }
          if (c.has("dt_xungKich")) b.push("Đoàn Thanh niên duy trì " + c.N("dt_xungKich") + " thanh niên xung kích giữ gìn an ninh trật tự" + (c.has("dt_xungKichTV") ? " (" + c.N("dt_xungKichTV") + ")" : ""));
          var s = [];
          if (a.length) s.push(capFirst(a.join("; ")) + ".");
          if (b.length) s.push(b.join("; ") + ".");
          if (s.length) P(s.join(" "));
        });
      });

      /* 4. Khu dân cư */
      sec(2, "Phát huy vai trò làm chủ của Nhân dân, xây dựng khu dân cư đoàn kết, an toàn, ấm no, hạnh phúc", function () {
        var a = [];
        if (c.has("pt_kdcCuoc")) a.push(c.pick(["Vận động Nhân dân phát huy tinh thần tự quản, tham gia giữ gìn an ninh trật tự, bảo vệ môi trường, xây dựng đời sống văn hóa với ", "Tổ chức vận động Nhân dân thực hiện tự quản ở khu dân cư, xây dựng đời sống văn hóa với "]) + c.N("pt_kdcCuoc") + (c.has("pt_kdcLuot") ? ", " + c.N("pt_kdcLuot") + " người" : ""));
        if (c.has("pt_hoGDVH")) a.push(c.N("pt_hoGDVH") + " hộ đăng ký gia đình văn hóa");
        if (c.has("pt_toTuQuan")) a.push("duy trì " + c.N("pt_toTuQuan") + " tự quản về an ninh trật tự, an toàn giao thông, bảo vệ môi trường");
        var b = [];
        if (c.has("pt_ngayHoiAp")) b.push(c.pick(["chỉ đạo ", "hướng dẫn "]) + c.RA("pt_ngayHoiAp", soAp) + " tổ chức Ngày hội Đại đoàn kết toàn dân tộc" + (c.has("pt_ngayHoiLuot") ? " với " + c.N("pt_ngayHoiLuot") + " người tham dự" : ""));
        if (c.has("pt_congTrinhKDC")) b.push(c.RA("pt_congTrinhKDC", soAp, "khu dân cư") + " có công trình, phần việc tiêu biểu");
        var s = [];
        if (a.length) s.push(capFirst(a.join("; ")) + ".");
        if (b.length) s.push(capFirst(b.join("; ")) + ".");
        if (s.length) P(s.join(" "));
      });

      /* 5. Đối ngoại */
      sec(2, "Đối ngoại Nhân dân và công tác người Việt Nam ở nước ngoài", function () {
        var a = [];
        if (c.has("dn_ttCuoc")) a.push("tuyên truyền về đối ngoại Nhân dân, chủ quyền biên giới, biển đảo " + c.N("dn_ttCuoc") + (c.has("dn_ttLuot") ? ", " + c.N("dn_ttLuot") + " người" : ""));
        if (c.has("dn_kieuBao")) a.push("vận động kiều bào hỗ trợ " + c.N("dn_kieuBao") + " cho người dân khó khăn");
        if (c.has("dn_bienDao")) a.push("trao " + c.N("dn_bienDao") + " quà" + (c.has("dn_bienDaoGT") ? " (" + c.N("dn_bienDaoGT") + ")" : "") + " cho người dân, lực lượng làm nhiệm vụ ở vùng biên giới, biển đảo");
        if (a.length) P(capFirst(a.join("; ")) + ".");
      });

      /* 6. Tổ chức, cán bộ, chuyển đổi số */
      sec(2, "Đổi mới tổ chức, phương thức hoạt động, nâng cao năng lực cán bộ, chuyển đổi số", function () {
        var a = [];
        if (c.has("mt_kienToanBCTMT")) a.push("kiện toàn Ban Công tác Mặt trận " + c.RA("mt_kienToanBCTMT", soAp));
        if (c.has("mt_hiepThuong")) a.push("tổ chức " + c.N("mt_hiepThuong") + " hội nghị hiệp thương");
        if (c.has("mt_boiDuongTB")) a.push(c.RA("mt_boiDuongTB", soAp) + " Trưởng Ban Công tác Mặt trận được bồi dưỡng");
        if (ky.lon && c.has("mt_bctmtTot")) a.push(c.RA("mt_bctmtTot", soAp, "Ban Công tác Mặt trận") + " xếp loại hoàn thành tốt nhiệm vụ trở lên (" + c.pct(c.v("mt_bctmtTot"), soAp, "Tỷ lệ Ban CTMT hoàn thành tốt") + ")");
        if (c.has("mt_tapHuanLuot")) a.push("cử " + c.N("mt_tapHuanLuot") + " cán bộ đi tập huấn, bồi dưỡng");
        if (c.has("mt_kiemTra")) a.push("kiểm tra " + c.N("mt_kiemTra"));
        var kt = [c.N("mt_khenTT"), c.N("mt_khenCN")].filter(Boolean);
        if (kt.length) a.push("khen thưởng " + kt.join(", "));
        var nb = c.T("mt_toChucNoiBat");
        var s = [];
        if (a.length || nb) s.push(c.pick(["Thực hiện tốt quy chế hoạt động; ", "Duy trì nền nếp chế độ làm việc; "]) + a.join("; ") + (nb ? (a.length ? "; " : "") + lowFirst(nb) : "") + ".");
        var d = [];
        if (c.has("mt_fanpage")) { d.push(c.RA("mt_fanpage", Number(cfg.soToChuc) || 5, "tổ chức") + " có fanpage hoạt động"); }
        if (c.has("mt_soHoa")) d.push("số hóa " + c.N("mt_soHoa") + ", tài liệu");
        if (c.has("mt_vbDienTu")) d.push("tỷ lệ văn bản điện tử, ký số đạt " + c.N("mt_vbDienTu"));
        if (c.has("mt_matTranSo")) d.push("ghi nhận " + c.N("mt_matTranSo") + " tương tác, phản ánh trên “Mặt trận số”");
        var cds = c.T("mt_cdsNoiBat");
        if (d.length || cds) s.push("Về chuyển đổi số: " + d.join("; ") + (cds ? (d.length ? "; " : "") + lowFirst(cds) : "") + ".");
        if (s.length) P(s.join(" "));

        /* Bảng tổng hợp đoàn viên, hội viên */
        var rows = [], tDT = 0, tXoa = 0, tMoi = 0, tTong = 0, coDT = false, coTong = false, coXoa = false, coMoi = false;
        var ds = [["Hội Nông dân", "nd_doiTuong", "nd_hvXoa", "nd_hvMoi", "nd_hvChiTieu", "nd_hvTong"],
          ["Hội Liên hiệp Phụ nữ", "pn_doiTuong", "pn_hvXoa", "pn_hvMoi", "pn_hvChiTieu", "pn_hvTong"],
          ["Đoàn Thanh niên (đoàn viên)", "dt_thanhNien", "dt_dvXoa", "dt_dvMoi", "dt_dvChiTieu", "dt_dvTong"],
          ["Hội Liên hiệp Thanh niên", null, null, null, null, "dt_hlhtnTong"],
          ["Hội Cựu chiến binh", "ccb_doiTuong", null, "ccb_hvMoi", "ccb_hvChiTieu", "ccb_hvTong"]];
        ds.forEach(function (r) {
          var dt = r[1] ? c.v(r[1]) : null, xoa = r[2] ? c.v(r[2]) : null, moi = r[3] ? c.v(r[3]) : null, ct = r[4] ? c.v(r[4]) : null, tong = c.v(r[5]);
          if (tong === null && moi === null) return;
          if (dt !== null) { tDT += dt; coDT = true; } if (xoa !== null) { tXoa += xoa; coXoa = true; } if (moi !== null) { tMoi += moi; coMoi = true; } if (tong !== null) { tTong += tong; coTong = true; }
          rows.push([r[0], dt !== null ? c.S(r[1]) : "", xoa !== null ? (c.S(r[2]) || "0") : "", moi !== null ? (c.S(r[3]) + (ct !== null ? "/" + c.S(r[4]) : "")) : "", tong !== null ? c.S(r[5]) : "", (moi !== null && ct) ? c.pct(moi, ct, "Tỷ lệ đạt chỉ tiêu phát triển - " + r[0]) : ""]);
        });
        if (rows.length >= 2 && c.full && ky.lon) {
          rows.push(["Tổng cộng", coDT ? c.C(tDT, "", "Tổng đối tượng tập hợp") : "", coXoa ? c.C(tXoa, "", "Tổng xóa tên") : "", coMoi ? c.C(tMoi, "", "Tổng phát triển mới") : "", coTong ? c.C(tTong, "", "Tổng đoàn viên, hội viên") : "", ""]);
          B.push({ t: "tabletitle", text: "Bảng tổng hợp đoàn viên, hội viên và tỷ lệ tập hợp quần chúng" });
          B.push({ t: "table", head: ["TT", "Tổ chức", "Đối tượng tập hợp", "Xóa qua củng cố", "Phát triển mới/chỉ tiêu", "Tổng số hiện nay", "Tỷ lệ đạt chỉ tiêu"],
            widths: [5, 25, 14, 13, 15, 14, 14],
            rows: rows.map(function (r, i) { return [i < rows.length - 1 ? String(i + 1) : "", r[0], r[1], r[2], r[3], r[4], r[5]]; }) });
          if (coDT && tDT > 0 && coTong) P("Tỷ lệ tập hợp quần chúng vào các tổ chức chính trị - xã hội đạt " + c.pct(tTong, tDT, "Tỷ lệ tập hợp = tổng ĐV, HV / tổng đối tượng") + " (" + c.C(tTong, "", "Tổng đoàn viên, hội viên") + "/" + c.C(tDT, "", "Tổng đối tượng tập hợp") + " người).");
        }
      });
    });

    /* ---------- III. Các tổ chức chính trị - xã hội ---------- */
    sec(1, "Kết quả hoạt động của các tổ chức chính trị - xã hội", function () {
      function hv(pre, ten, donvi) {
        var moi = pre + "_hvMoi", ct = pre + "_hvChiTieu", xoa = pre + "_hvXoa", tong = pre + "_hvTong", chi = pre + "_chiHoi", dau = pre + "_hvDauKy", tot = pre + "_chiHoiTot";
        if (pre === "dt") { moi = "dt_dvMoi"; ct = "dt_dvChiTieu"; xoa = "dt_dvXoa"; tong = "dt_dvTong"; chi = "dt_toChuc"; dau = "dt_dvDauKy"; tot = "dt_chiDoanTot"; }
        var a = [];
        if (c.has(moi)) a.push(c.pick(["phát triển mới ", "kết nạp mới "]) + c.R(moi, ct) + (c.has(ct) ? ", đạt " + c.pct(c.v(moi), c.v(ct), "Tỷ lệ phát triển " + donvi + " - " + ten) : ""));
        if (c.has(xoa)) a.push("xóa tên qua rà soát " + c.N(xoa));
        if (c.has(tong)) {
          var bd = "";
          if (c.has(dau)) { var ch = c.v(tong) - c.v(dau); bd = ch === 0 ? " (bằng đầu kỳ)" : " (" + (ch > 0 ? "tăng " : "giảm ") + c.C(Math.abs(ch), donvi, "Chênh lệch so với đầu kỳ - " + ten) + " so với đầu kỳ là " + c.S(dau) + ")"; }
          a.push("hiện có " + c.N(tong) + bd + (c.has(chi) ? " trong " + c.N(chi) : ""));
        } else if (c.has(chi)) a.push("sinh hoạt trong " + c.N(chi));
        if (ky.lon && c.has(tot)) a.push(c.R(tot, chi) + " xếp loại hoàn thành tốt nhiệm vụ trở lên");
        return a;
      }
      function ttCau(pre, chu, viec, ai, keKT) {
        var cuoc = pre + "_ttCuoc", ct = pre + "_ttChuTri", luot = pre + "_ttLuot", nd = pre + "_ttNoiDung";
        var noi = c.T(nd);
        if (!c.has(cuoc) && !noi) return null;
        var tr = [];
        if (c.has(ct)) tr.push(chu + " chủ trì " + c.N(ct));
        if (keKT && c.has(keKT)) tr.push(c.N(keKT) + " tập huấn, chuyển giao khoa học kỹ thuật");
        var x = "";
        if (c.has(cuoc)) {
          x = c.pick(["tổ chức, phối hợp tổ chức ", "tổ chức và phối hợp tổ chức "]) + c.S(cuoc) + " " + viec + (tr.length ? " (trong đó " + tr.join("; ") + ")" : "") + (c.has(luot) ? " với " + c.N(luot) + " " + ai + " tham dự" : "");
          if (noi) x += c.pick([", nội dung tập trung vào ", "; nội dung chủ yếu là "]) + lowFirst(noi);
        } else x = "nội dung " + viec.replace(/^cuộc /, "") + " tập trung vào " + lowFirst(noi);
        return x;
      }
      function khen(pre) { var k = [c.N(pre + "_khenTT"), c.N(pre + "_khenCN")].filter(Boolean); return k.length ? "khen thưởng " + k.join(", ") : null; }
      function nbat(k) { var t = c.T(k); return t ? capFirst(t) + "." : null; }

      sec(2, "Hội Nông dân", function () {
        var a = [];
        var t1 = ttCau("nd", "Hội", "cuộc tuyên truyền, sinh hoạt, tập huấn", "cán bộ, hội viên, Nhân dân", "nd_tapHuanKT"); if (t1) a.push(t1);
        a = a.concat(hv("nd", "Hội Nông dân", "hội viên"));
        if (c.has("nd_hoiPhi")) a.push("thu hội phí đạt " + c.N("nd_hoiPhi"));
        var sh = c.T("nd_sinhHoat"); if (sh) a.push("tỷ lệ sinh hoạt " + sh.replace(/%$/, "") + "%");
        if (c.has("nd_kiemTra")) a.push("kiểm tra, giám sát " + c.N("nd_kiemTra"));
        var k = khen("nd"); if (k) a.push(k);
        if (a.length) P("- " + capFirst(a.join("; ")) + ".", "bullet");
        var b = [];
        var sx = [c.N("nd_sxkdXa") ? c.N("nd_sxkdXa") + " đạt cấp xã" : null, c.N("nd_sxkdTP") ? c.N("nd_sxkdTP") + " cấp thành phố" : null, c.N("nd_sxkdTW") ? c.N("nd_sxkdTW") + " cấp Trung ương" : null].filter(Boolean);
        if (sx.length) b.push("Phong trào nông dân thi đua sản xuất, kinh doanh giỏi có " + sx.join(", "));
        var tl = [];
        if (c.has("nd_htxMoi")) tl.push(c.N("nd_htxMoi"));
        if (c.has("nd_thtMoi")) tl.push(c.N("nd_thtMoi") + (c.has("nd_thtTV") ? " (" + c.N("nd_thtTV") + ")" : ""));
        if (c.has("nd_clbMoi")) tl.push(c.N("nd_clbMoi") + ", chi, tổ hội nghề nghiệp");
        if (tl.length) b.push("thành lập mới " + tl.join(", "));
        if (c.has("nd_moHinh")) b.push("duy trì, nhân rộng " + c.N("nd_moHinh") + " sản xuất hiệu quả" + (c.has("nd_moHinhHa") ? " trên " + c.N("nd_moHinhHa") : ""));
        if (c.has("nd_tieuThu")) b.push("kết nối tiêu thụ " + c.N("nd_tieuThu") + " nông sản");
        if (c.has("nd_vatTu")) b.push("phối hợp cung ứng giống, vật tư, chế phẩm trị giá " + c.N("nd_vatTu"));
        if (b.length) P("- " + capFirst(b.join("; ")) + ".", "bullet");
        var v = [];
        if (c.has("nd_quyGN")) v.push("Quỹ Hỗ trợ nông dân giải ngân " + c.N("nd_quyGN") + (c.has("nd_quyGNHo") ? " cho " + c.N("nd_quyGNHo") : "") + (c.has("nd_quyDuNo") ? " (dư nợ " + c.N("nd_quyDuNo") + (c.has("nd_quyDuNoHo") ? ", " + c.N("nd_quyDuNoHo") : "") + ")" : ""));
        else if (c.has("nd_quyDuNo")) v.push("Quỹ Hỗ trợ nông dân dư nợ " + c.N("nd_quyDuNo") + (c.has("nd_quyDuNoHo") ? ", " + c.N("nd_quyDuNoHo") : ""));
        if (c.has("nd_utDuNo")) v.push("vốn ủy thác Ngân hàng Chính sách xã hội dư nợ " + c.N("nd_utDuNo") + (c.has("nd_utHo") ? ", " + c.N("nd_utHo") : "") + (c.has("nd_utQuaHan") ? ", nợ quá hạn " + c.N("nd_utQuaHan") : ""));
        if (c.has("nd_bhxh")) v.push("vận động " + c.R("nd_bhxh", "nd_bhxhChiTieu") + " tham gia bảo hiểm xã hội tự nguyện" + (c.has("nd_bhxhChiTieu") ? " (đạt " + c.pct(c.v("nd_bhxh"), c.v("nd_bhxhChiTieu"), "Tỷ lệ BHXH tự nguyện so chỉ tiêu") + ")" : ""));
        if (c.has("nd_bhyt")) v.push(c.N("nd_bhyt") + " hội viên có bảo hiểm y tế");
        var hq = [c.N("nd_quaPhan") ? c.N("nd_quaPhan") + " quà" + (c.has("nd_quaGiaTri") ? " (" + c.N("nd_quaGiaTri") + ")" : "") : null, c.N("nd_gao") ? c.N("nd_gao") + " gạo" : null].filter(Boolean);
        if (!c.has("nd_quaPhan") && c.has("nd_quaGiaTri")) hq.unshift("quà trị giá " + c.N("nd_quaGiaTri"));
        if (hq.length) v.push("hỗ trợ " + hq.join(", "));
        if (c.has("nd_congTrinh")) v.push("phối hợp xây dựng " + c.N("nd_congTrinh") + " giao thông nông thôn" + (c.has("nd_congTrinhGT") ? " (trị giá " + c.N("nd_congTrinhGT") + ")" : ""));
        var hd = [];
        if (c.has("nd_hienDat")) hd.push("hiến " + c.N("nd_hienDat") + " đất");
        if (c.has("nd_dongGop")) hd.push("đóng góp " + c.N("nd_dongGop") + " tu sửa đường, công trình");
        if (hd.length) v.push("hội viên " + hd.join(", "));
        if (c.has("nd_baoBi")) v.push("thu gom " + c.N("nd_baoBi") + " bao bì thuốc bảo vệ thực vật");
        if (v.length) P("- " + capFirst(v.join("; ")) + ".", "bullet");
        var nb = nbat("nd_noiBat"); if (nb) P("- " + nb, "bullet");
      });

      sec(2, "Hội Liên hiệp Phụ nữ", function () {
        var a = [];
        if (c.has("pn_quaPhan") || c.has("pn_quaGiaTri")) a.push("phối hợp thăm, tặng " + (c.N("pn_quaPhan") || "quà") + " quà" + (c.has("pn_quaGiaTri") ? " (" + c.N("pn_quaGiaTri") + ")" : "") + " cho gia đình chính sách, hộ nghèo, hội viên khó khăn");
        if (c.has("pn_gh0dAp")) a.push("duy trì “Gian hàng 0 đồng” tại " + c.N("pn_gh0dAp") + (c.has("pn_gh0dQuanAo") || c.has("pn_gh0dQua") ? " (" + [c.N("pn_gh0dQuanAo") ? c.N("pn_gh0dQuanAo") + " quần áo" : null, c.N("pn_gh0dQua") ? c.N("pn_gh0dQua") + " quà" : null].filter(Boolean).join(", ") + ")" : ""));
        var t2 = ttCau("pn", "Hội", "cuộc tuyên truyền", "hội viên, phụ nữ, Nhân dân"); if (t2) a.push(t2);
        if (c.has("pn_hoiThi")) { var ht = c.T("pn_hoiThiTen"); a.push("tổ chức " + c.S("pn_hoiThi") + " hội thi, hoạt động văn hóa, văn nghệ, thể thao" + (ht ? " (" + ht.split(/\s*;\s*/).map(function (t) { return /^“/.test(t) ? t : "“" + t.replace(/^"|"$/g, "") + "”"; }).join(", ") + ")" : "")); }
        if (a.length) P("- " + capFirst(a.join("; ")) + ".", "bullet");
        var b = [];
        if (c.has("pn_toMoi")) b.push("thành lập mới " + c.N("pn_toMoi") + ", nhóm, câu lạc bộ" + (c.has("pn_toMoiTV") ? " với " + c.N("pn_toMoiTV") : ""));
        if (c.has("pn_toDuyTri")) b.push("duy trì " + c.N("pn_toDuyTri") + (c.has("pn_toDuyTriTV") ? " với " + c.N("pn_toDuyTriTV") : ""));
        if (c.has("pn_ho5k3s")) b.push("thêm " + c.N("pn_ho5k3s") + " đạt tiêu chí “Gia đình 5 không, 3 sạch, 3 an”");
        if (c.has("pn_duongHoa")) b.push("công trình “Đường hoa, nhà sạch” " + c.N("pn_duongHoa"));
        if (c.has("pn_hoKD")) b.push("hỗ trợ " + c.N("pn_hoKD") + " kinh doanh nữ");
        if (c.has("pn_meDoDau")) b.push("nhận đỡ đầu " + c.N("pn_meDoDau") + " có hoàn cảnh khó khăn (“Mẹ đỡ đầu”)");
        if (c.has("pn_utTo") || c.has("pn_utDuNo")) b.push("quản lý " + (c.N("pn_utTo") || "các tổ") + " vay vốn ủy thác" + ngoac([c.has("pn_utDuNo") ? "dư nợ " + c.N("pn_utDuNo") : null, c.N("pn_utTV"), c.has("pn_utQuaHan") ? "nợ quá hạn " + c.N("pn_utQuaHan") : null], ", "));
        if (c.has("pn_qtdTo")) b.push("phối hợp Quỹ tín dụng nhân dân duy trì " + c.N("pn_qtdTo") + ngoac([c.N("pn_qtdTV"), c.has("pn_qtdTien") ? "vay " + c.N("pn_qtdTien") : null], ", "));
        if (b.length) P("- " + capFirst(b.join("; ")) + ".", "bullet");
        var h = hv("pn", "Hội Liên hiệp Phụ nữ", "hội viên");
        var k = khen("pn"); if (k) h.push(k);
        if (h.length) P("- " + capFirst(h.join("; ")) + ".", "bullet");
        var nb = nbat("pn_noiBat"); if (nb) P("- " + nb, "bullet");
      });

      sec(2, "Đoàn TNCS Hồ Chí Minh", function () {
        var a = [];
        var t3 = ttCau("dt", "Đoàn", "cuộc tuyên truyền, giáo dục", "đoàn viên, thanh thiếu nhi, Nhân dân"); if (t3) a.push(t3);
        if (c.has("dt_clbLLT")) a.push("duy trì Câu lạc bộ Lý luận trẻ (" + c.N("dt_clbLLT") + ")");
        if (c.has("dt_cotCan")) a.push(c.N("dt_cotCan") + " cốt cán nắm tình hình tư tưởng thanh thiếu niên");
        if (a.length) P("- " + capFirst(a.join("; ")) + ".", "bullet");
        var b = [];
        if (c.has("dt_tnLuot")) b.push("hoạt động tình nguyện thu hút " + c.N("dt_tnLuot"));
        if (c.has("dt_congTrinh")) b.push("thực hiện " + c.N("dt_congTrinh") + ", phần việc" + (c.has("dt_congTrinhGT") ? " (" + c.N("dt_congTrinhGT") + ")" : ""));
        if (c.has("dt_duongVS")) b.push(c.N("dt_duongVS") + " đường được vệ sinh, trồng hoa");
        if (c.has("dt_quaPhan") || c.has("dt_quaGiaTri")) b.push("trao " + (c.N("dt_quaPhan") || "") + " quà" + (c.has("dt_quaGiaTri") ? " (" + c.N("dt_quaGiaTri") + ")" : ""));
        if (c.has("dt_khoiNghiep")) b.push("hỗ trợ " + c.N("dt_khoiNghiep") + " khởi nghiệp");
        if (c.has("dt_vayHo")) b.push("bình xét cho vay " + c.N("dt_vayHo") + (c.has("dt_vayTien") ? " (" + c.N("dt_vayTien") + ")" : ""));
        if (c.has("dt_huongNghiep")) b.push("tư vấn hướng nghiệp, việc làm " + c.N("dt_huongNghiep"));
        if (c.has("dt_ngoaiNgu")) b.push("nâng cao ngoại ngữ, tin học cho " + c.N("dt_ngoaiNgu"));
        if (c.has("dt_yKienST")) b.push("đưa " + c.N("dt_yKienST") + ", sáng kiến lên “Ngân hàng ý kiến sáng tạo”");
        if (c.has("dt_vhttLuot")) b.push("hoạt động văn hóa, thể thao, thiếu nhi thu hút " + c.N("dt_vhttLuot"));
        if (b.length) P("- " + capFirst(b.join("; ")) + ".", "bullet");
        var h = [];
        if (c.has("dt_dvMoi")) h.push("phát triển " + c.R("dt_dvMoi", "dt_dvChiTieu") + (c.has("dt_dvChiTieu") ? " (đạt " + c.pct(c.v("dt_dvMoi"), c.v("dt_dvChiTieu"), "Tỷ lệ phát triển đoàn viên") + ")" : ""));
        if (c.has("dt_dvXoa")) h.push("xóa tên " + c.N("dt_dvXoa"));
        if (c.has("dt_dvTruongThanh")) h.push("trưởng thành Đoàn " + c.N("dt_dvTruongThanh"));
        if (c.has("dt_dvTong")) {
          var bd = "";
          if (c.has("dt_dvDauKy")) { var ch = c.v("dt_dvTong") - c.v("dt_dvDauKy"); bd = ch === 0 ? " (bằng đầu kỳ)" : " (" + (ch > 0 ? "tăng " : "giảm ") + c.C(Math.abs(ch), "đoàn viên", "Chênh lệch đoàn viên so với đầu kỳ") + " so với đầu kỳ là " + c.S("dt_dvDauKy") + ")"; }
          h.push("hiện có " + c.N("dt_dvTong") + bd + (c.has("dt_toChuc") ? " trong " + c.N("dt_toChuc") + " Đoàn" : ""));
        }
        if (ky.lon && c.has("dt_chiDoanTot")) h.push(c.N("dt_chiDoanTot") + " xếp loại hoàn thành tốt nhiệm vụ trở lên");
        if (c.has("dt_hlhtnTong")) h.push(c.N("dt_hlhtnTong") + " Hội Liên hiệp Thanh niên" + (c.has("dt_thanhNien") ? "/" + c.N("dt_thanhNien") : ""));
        var k = khen("dt"); if (k) h.push(k);
        if (h.length) P("- " + capFirst(h.join("; ")) + ".", "bullet");
        var nb = nbat("dt_noiBat"); if (nb) P("- " + nb, "bullet");
      });

      sec(2, "Hội Cựu chiến binh", function () {
        var a = [];
        var t4 = ttCau("ccb", "Hội", "cuộc sinh hoạt, tuyên truyền", "cán bộ, hội viên, Nhân dân"); if (t4) a.push(t4);
        if (c.has("ccb_nq35")) a.push("thực hiện " + c.N("ccb_nq35") + " hoạt động bảo vệ nền tảng tư tưởng của Đảng");
        if (c.has("ccb_hgVu")) a.push("tham gia hòa giải " + c.N("ccb_hgVu") + (c.has("ccb_hgThanh") ? ", thành " + c.N("ccb_hgThanh") + " (" + c.pct(c.v("ccb_hgThanh"), c.v("ccb_hgVu"), "Tỷ lệ hòa giải thành - Hội CCB") + ")" : ""));
        if (c.has("ccb_duBi")) a.push(c.N("ccb_duBi") + " quân nhân dự bị tham gia huấn luyện");
        if (a.length) P("- " + capFirst(a.join("; ")) + ".", "bullet");
        var b = [];
        var ng = [c.N("ccb_hoNgheo") ? c.N("ccb_hoNgheo") + " nghèo" : null, c.N("ccb_hoCanNgheo") ? c.N("ccb_hoCanNgheo") + " cận nghèo" : null].filter(Boolean);
        if (ng.length) b.push("toàn Hội còn " + ng.join(", "));
        else if (c.hasZero("ccb_hoNgheo")) { c.v("ccb_hoNgheo"); b.push("toàn Hội không còn hộ nghèo"); }
        if (c.has("ccb_thoatNgheo")) b.push(c.N("ccb_thoatNgheo") + " thoát nghèo");
        if (c.has("ccb_vonGN")) b.push("vốn giúp nhau " + c.N("ccb_vonGN") + (c.has("ccb_vonGNHV") ? " cho " + c.N("ccb_vonGNHV") : ""));
        if (c.has("ccb_utTo") || c.has("ccb_utDuNo")) b.push("quản lý " + (c.N("ccb_utTo") || "các tổ") + " vay vốn" + ngoac([c.N("ccb_utHo"), c.has("ccb_utDuNo") ? "dư nợ " + c.N("ccb_utDuNo") : null, c.has("ccb_utQuaHan") ? "nợ quá hạn " + c.N("ccb_utQuaHan") : null, c.has("ccb_utKhoanh") ? "nợ khoanh " + c.N("ccb_utKhoanh") : null], ", "));
        if (c.has("ccb_viecLam")) b.push("giải quyết việc làm cho " + c.N("ccb_viecLam"));
        if (c.has("ccb_quaPhan") || c.has("ccb_quaGiaTri")) b.push("tặng " + (c.N("ccb_quaPhan") || "") + " quà" + (c.has("ccb_quaGiaTri") ? " (" + c.N("ccb_quaGiaTri") + ")" : ""));
        var mt = [];
        if (c.has("ccb_trongCay")) mt.push("trồng " + c.N("ccb_trongCay") + " xanh");
        if (c.has("ccb_phatHoang")) mt.push("phát hoang " + c.N("ccb_phatHoang") + " lộ giới");
        if (c.has("ccb_trongHoa")) mt.push("trồng hoa " + c.N("ccb_trongHoa") + " đường");
        if (mt.length) b.push(mt.join(", "));
        if (c.has("ccb_tuVanSK")) b.push("tư vấn sức khỏe cho " + c.N("ccb_tuVanSK"));
        if (b.length) P("- " + capFirst(b.join("; ")) + ".", "bullet");
        var h = hv("ccb", "Hội Cựu chiến binh", "hội viên");
        if (c.has("ccb_hvDangVien")) h.push(c.S("ccb_hvDangVien") + " hội viên là đảng viên");
        if (c.has("ccb_tapHuan")) h.push("cán bộ Hội tham dự " + c.N("ccb_tapHuan") + " tập huấn");
        if (c.has("ccb_bhyt")) h.push(c.N("ccb_bhyt") + " hội viên có bảo hiểm y tế");
        var k = khen("ccb"); if (k) h.push(k);
        if (h.length) P("- " + capFirst(h.join("; ")) + ".", "bullet");
        var nb = nbat("ccb_noiBat"); if (nb) P("- " + nb, "bullet");
      });

      sec(2, "Hoạt động của các hội quần chúng", function () {
        var a = [];
        if (c.has("ctd_hvTong")) a.push("hiện có " + c.N("ctd_hvTong") + (c.has("ctd_chiHoi") ? " trong " + c.N("ctd_chiHoi") : "") + (c.has("ctd_hvMoi") ? ", kết nạp mới " + c.N("ctd_hvMoi") : ""));
        else if (c.has("ctd_hvMoi")) a.push("kết nạp mới " + c.N("ctd_hvMoi"));
        if (c.has("ctd_quaPhan") || c.has("ctd_quaGiaTri")) a.push("trao " + (c.N("ctd_quaPhan") || "") + " quà nhân đạo, cứu trợ" + (c.has("ctd_quaGiaTri") ? " (" + c.N("ctd_quaGiaTri") + ")" : ""));
        if (c.has("ctd_hienMauDot")) a.push("tổ chức " + c.N("ctd_hienMauDot") + " hiến máu tình nguyện" + (c.has("ctd_hienMauDV") ? ", tiếp nhận " + c.N("ctd_hienMauDV") + " máu" : ""));
        if (c.has("ctd_khamBenh")) a.push("khám bệnh, cấp thuốc miễn phí " + c.N("ctd_khamBenh"));
        if (c.has("ctd_soCuu")) a.push("tập huấn sơ cấp cứu, phòng chống thiên tai " + c.N("ctd_soCuu"));
        var t1 = c.T("ctd_noiBat"); if (t1) a.push(lowFirst(t1));
        if (a.length) P("- Hội Chữ thập đỏ (do Hội Cựu chiến binh phụ trách): " + a.join("; ") + ".", "bullet");
        var b = [];
        if (c.has("nct_hvTong")) b.push("hiện có " + c.N("nct_hvTong") + (c.has("nct_chiHoi") ? " trong " + c.N("nct_chiHoi") : "") + (c.has("nct_hvMoi") ? ", kết nạp mới " + c.N("nct_hvMoi") : ""));
        else if (c.has("nct_hvMoi")) b.push("kết nạp mới " + c.N("nct_hvMoi"));
        if (c.has("nct_ttCuoc")) b.push("tổ chức " + c.N("nct_ttCuoc") + " sinh hoạt, tuyên truyền" + (c.has("nct_ttLuot") ? " với " + c.N("nct_ttLuot") : ""));
        if (c.has("nct_mungTho")) b.push("chúc thọ, mừng thọ " + c.N("nct_mungTho") + " cao tuổi");
        if (c.has("nct_quaPhan") || c.has("nct_quaGiaTri")) b.push("tặng " + (c.N("nct_quaPhan") || "") + " quà" + (c.has("nct_quaGiaTri") ? " (" + c.N("nct_quaGiaTri") + ")" : ""));
        if (c.has("nct_clb")) b.push("duy trì " + c.N("nct_clb") + (c.has("nct_clbTV") ? " (" + c.N("nct_clbTV") + ")" : ""));
        if (c.has("nct_sucKhoe")) b.push(c.N("nct_sucKhoe") + " người cao tuổi được khám, tư vấn sức khỏe");
        var t2 = c.T("nct_noiBat"); if (t2) b.push(lowFirst(t2));
        if (b.length) P("- Hội Người cao tuổi (do Hội Liên hiệp Phụ nữ phụ trách): " + b.join("; ") + ".", "bullet");
      });
    });

    /* ---------- IV. Đánh giá chung ---------- */
    var hl = []; /* điểm nổi bật để dùng cho ưu điểm */
    sec(1, "Đánh giá chung", function () {
      /* 1. Chỉ tiêu */
      var ctRaw = (data.mt_chiTieu || []).filter(function (r) { return r && r.ten && (r.ketQua || r.danhGia); });
      if (ky.lon && ctRaw.length) {
        sec(2, "Kết quả thực hiện các chỉ tiêu nghị quyết", function () {
          c.used.mt_chiTieu = true;
          var nhom = { "Vượt": [], "Đạt": [], "Chưa đạt": [], "Chưa đánh giá": [] };
          ctRaw.forEach(function (r) { var g = nhom[r.danhGia] ? r.danhGia : "Chưa đánh giá"; nhom[g].push(r); c.allowText(r.ten + " " + (r.keHoach || "") + " " + (r.ketQua || ""), "Bảng chỉ tiêu"); });
          var N = ctRaw.length;
          var tom = [];
          ["Vượt", "Đạt", "Chưa đạt", "Chưa đánh giá"].forEach(function (g) { if (nhom[g].length) tom.push(lowFirst(g) + " " + c.C(nhom[g].length, "", "Số chỉ tiêu " + g)); });
          var dat = nhom["Vượt"].length + nhom["Đạt"].length;
          P("Nghị quyết xác định " + c.C(N, "chỉ tiêu", "Tổng số chỉ tiêu") + "; kết quả: " + tom.join(", ") + (dat ? "; tỷ lệ đạt và vượt " + c.pct(dat, N, "Tỷ lệ chỉ tiêu đạt và vượt") : "") + ".");
          ["Vượt", "Đạt", "Chưa đạt", "Chưa đánh giá"].forEach(function (g) {
            if (!nhom[g].length) return;
            P("- " + g + " (" + c.C(nhom[g].length, "", "") + "): " + nhom[g].map(function (r) { return r.ten + (r.ketQua ? " (" + clean(r.ketQua) + (r.keHoach ? "/" + lowFirst(clean(r.keHoach)) : "") + ")" : ""); }).join("; ") + ".", "bullet");
          });
          if (dat) hl.push({ w: 3, s: c.C(dat, "", "") + "/" + c.C(N, "", "") + " chỉ tiêu nghị quyết đạt và vượt" });
          if (nhom["Chưa đạt"].length) hl.chuaDat = nhom["Chưa đạt"];
        });
      }

      /* Ưu điểm */
      sec(2, "Ưu điểm", function () {
        var nl = c.sum(["as_quaGiaTri", "nd_quaGiaTri", "pn_quaGiaTri", "dt_quaGiaTri", "ccb_quaGiaTri", "as_nhaGT", "ccb_ntddGT", "as_sinhKeGT", "as_congTrinhGT"]);
        var nha = c.sum(["as_nhaMoi", "ccb_ntddMoi", "as_nhaSua", "ccb_ntddSua"]);
        if (nl) hl.push({ w: 5, s: c.pick(["Công tác an sinh xã hội là điểm sáng", "An sinh xã hội được quan tâm thực hiện hiệu quả"]) + ": huy động " + c.C(nl, "triệu đồng", "Tổng nguồn lực an sinh") + " nguồn lực xã hội" + (nha ? ", hỗ trợ xây mới, sửa chữa " + c.C(nha, "căn", "Tổng nhà xây mới và sửa chữa") + " nhà" : "") + ", thể hiện tinh thần “không để ai bị bỏ lại phía sau”" });
        var gs = c.sum(["gs_tong", "nd_giamSat", "pn_giamSat", "dt_giamSat", "ccb_giamSat"]);
        if (gs) hl.push({ w: 4, s: "Giám sát, phản biện xã hội được triển khai với " + c.C(gs, "cuộc giám sát", "Tổng số cuộc giám sát") + (c.has("tx_yKien") ? "; " + c.N("tx_yKien") + ", kiến nghị của cử tri được tổng hợp, phản ánh kịp thời" : "") });
        var vuot = [];
        [["Hội Nông dân", "nd_hvMoi", "nd_hvChiTieu"], ["Hội Liên hiệp Phụ nữ", "pn_hvMoi", "pn_hvChiTieu"], ["Đoàn Thanh niên", "dt_dvMoi", "dt_dvChiTieu"], ["Hội Cựu chiến binh", "ccb_hvMoi", "ccb_hvChiTieu"]].forEach(function (r) {
          var a = toNum(data[r[1]]), b = toNum(data[r[2]]);
          if (a !== null && b && a >= b) vuot.push(r[0] + " " + c.S(r[1]) + "/" + c.S(r[2]));
        });
        if (vuot.length) hl.push({ w: 3, s: "Công tác phát triển đoàn viên, hội viên đạt, vượt chỉ tiêu (" + vuot.join("; ") + ")" });
        if (c.has("pt_ngayHoiAp") && c.v("pt_ngayHoiAp") >= soAp) hl.push({ w: 3, s: c.C(100, "%", "Tỷ lệ ấp tổ chức Ngày hội") + " khu dân cư tổ chức Ngày hội Đại đoàn kết toàn dân tộc" });
        if (c.has("qp_giaoQuan") && c.has("qp_giaoQuanCT") && c.v("qp_giaoQuan") >= c.v("qp_giaoQuanCT")) hl.push({ w: 2, s: "Công tác giao quân đạt " + c.pct(c.v("qp_giaoQuan"), c.v("qp_giaoQuanCT"), "Tỷ lệ giao quân") + " chỉ tiêu" });
        if (c.has("mt_tinBai")) hl.push({ w: 2, s: "Chuyển đổi số có chuyển biến, " + c.N("mt_tinBai") + " được đăng tải trên không gian mạng" });
        if (c.has("nd_sxkdTW")) hl.push({ w: 1, s: c.N("nd_sxkdTW") + " nông dân sản xuất, kinh doanh giỏi cấp Trung ương" });
        if (c.has("dc_hgVu") && c.has("dc_hgThanh") && c.v("dc_hgThanh") / c.v("dc_hgVu") >= 0.8) hl.push({ w: 2, s: "Hòa giải ở cơ sở đạt tỷ lệ thành " + c.pct(c.v("dc_hgThanh"), c.v("dc_hgVu"), "Tỷ lệ hòa giải thành") });
        if (!hl.length) return;
        var rng = c.rng;
        hl.forEach(function (h) { h.k = h.w + rng() * 1.5; });
        var chon = hl.slice().sort(function (a, b) { return b.k - a.k; }).slice(0, ky.lon ? 5 : 3);
        P(c.pick([
          "Mặt trận và các tổ chức chính trị - xã hội bám sát sự lãnh đạo của cấp ủy, phối hợp chặt chẽ với chính quyền, triển khai đồng bộ các nhiệm vụ, nổi bật là:",
          "Dưới sự lãnh đạo, chỉ đạo của cấp ủy, Mặt trận và các tổ chức chính trị - xã hội chủ động, linh hoạt triển khai nhiệm vụ, đạt nhiều kết quả, nổi bật là:",
          "Mặt trận và các tổ chức chính trị - xã hội đã đoàn kết, chủ động thực hiện nhiệm vụ, nhiều mặt công tác có chuyển biến tích cực, nổi bật là:"
        ]));
        chon.forEach(function (h) { P("- " + capFirst(h.s) + ".", "bullet"); });
      });

      /* Hạn chế */
      sec(2, "Hạn chế", function () {
        var ds = c.L("mt_hanChe").concat(c.lines("mt_hanCheKhac"));
        if (hl.chuaDat) ds.push("Còn " + c.C(hl.chuaDat.length, "chỉ tiêu", "Số chỉ tiêu chưa đạt") + " chưa đạt: " + hl.chuaDat.map(function (r) { return lowFirst(r.ten); }).join("; "));
        var hvThieu = [];
        [["Hội Nông dân", "nd_hvMoi", "nd_hvChiTieu"], ["Hội Liên hiệp Phụ nữ", "pn_hvMoi", "pn_hvChiTieu"], ["Đoàn Thanh niên", "dt_dvMoi", "dt_dvChiTieu"], ["Hội Cựu chiến binh", "ccb_hvMoi", "ccb_hvChiTieu"]].forEach(function (r) {
          var a = toNum(data[r[1]]), b = toNum(data[r[2]]);
          if (a !== null && b && a < b) hvThieu.push(r[0] + " " + c.S(r[1]) + "/" + c.S(r[2]));
        });
        if (hvThieu.length) ds.push("Công tác phát triển đoàn viên, hội viên chưa đạt chỉ tiêu (" + hvThieu.join("; ") + ")");
        var nqh = [];
        [["Hội Nông dân", "nd_utQuaHan"], ["Hội Liên hiệp Phụ nữ", "pn_utQuaHan"], ["Hội Cựu chiến binh", "ccb_utQuaHan"]].forEach(function (r) { var v = toNum(data[r[1]]); if (v !== null && v > 1) nqh.push(r[0] + " " + c.N(r[1])); });
        if (nqh.length) ds.push("Tỷ lệ nợ quá hạn ở một số tổ vay vốn còn cao (" + nqh.join("; ") + ")");
        if (c.has("tx_yKien") && c.has("tx_daTL") && c.v("tx_daTL") < c.v("tx_yKien")) ds.push("Còn " + c.C(c.v("tx_yKien") - c.v("tx_daTL"), "kiến nghị", "Kiến nghị cử tri chưa được trả lời = tổng - đã trả lời") + " của cử tri chưa được trả lời, giải quyết");
        if (c.has("gs_kn") && c.has("gs_knGQ") && c.v("gs_knGQ") < c.v("gs_kn")) ds.push("Còn " + c.C(c.v("gs_kn") - c.v("gs_knGQ"), "kiến nghị", "Kiến nghị sau giám sát chưa giải quyết") + " sau giám sát chưa được giải quyết");
        if (c.has("dc_donNhan") && c.has("dc_donGQ") && c.v("dc_donGQ") < c.v("dc_donNhan")) ds.push("Còn " + c.C(c.v("dc_donNhan") - c.v("dc_donGQ"), "đơn", "Đơn thư chưa giải quyết") + " thư chưa được giải quyết dứt điểm");
        var thangNH = ky.thangCo.indexOf(11) >= 0;
        if (thangNH && c.has("pt_ngayHoiAp") && c.v("pt_ngayHoiAp") < soAp) ds.push("Còn " + c.C(soAp - c.v("pt_ngayHoiAp"), "ấp", "Số ấp chưa tổ chức Ngày hội") + " chưa tổ chức Ngày hội Đại đoàn kết toàn dân tộc");
        if (c.has("qp_giaoQuan") && c.has("qp_giaoQuanCT") && c.v("qp_giaoQuan") < c.v("qp_giaoQuanCT")) ds.push("Công tác giao quân chưa đạt chỉ tiêu (" + c.R("qp_giaoQuan", "qp_giaoQuanCT") + ")");
        if (!ds.length) { P(c.pick(["Bên cạnh kết quả đạt được, một số nhiệm vụ cần tiếp tục tập trung thực hiện trong thời gian tới.", "Một số mặt công tác cần tiếp tục được quan tâm, nâng chất trong thời gian tới."])); return; }
        P(c.pick(["Bên cạnh những kết quả đạt được, công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội còn một số hạn chế:", "Tuy nhiên, công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội vẫn còn những hạn chế cần khắc phục:", "Bên cạnh kết quả đạt được, vẫn còn một số hạn chế cần nghiêm túc nhìn nhận:"]));
        ds.forEach(function (s) { P("- " + capFirst(clean(s)) + ".", "bullet"); });
        if (!ky.lon) { var cq = c.L("mt_nnChuQuan"); if (cq.length) P(c.pick(["Nguyên nhân chủ yếu do ", "Nguyên nhân của hạn chế chủ yếu là do "]) + andJoin(cq) + "."); }
      });

      /* Nguyên nhân */
      if (ky.lon) sec(2, "Nguyên nhân", function () {
        P("a) Nguyên nhân của ưu điểm", "h4");
        P(c.pick([
          "Sự lãnh đạo, chỉ đạo sâu sát của Ban Thường vụ, Thường trực Đảng ủy; sự hướng dẫn kịp thời của Ủy ban MTTQ Việt Nam cấp trên và các tổ chức chính trị - xã hội cấp trên; sự phối hợp chặt chẽ của Hội đồng nhân dân, Ủy ban nhân dân xã; sự đoàn kết, trách nhiệm của đội ngũ cán bộ từ xã đến ấp và sự đồng thuận của Nhân dân.",
          "Có được kết quả trên là nhờ sự lãnh đạo, chỉ đạo của cấp ủy, sự phối hợp của chính quyền, sự hướng dẫn của Mặt trận và các tổ chức chính trị - xã hội cấp trên; đội ngũ cán bộ nhiệt tình, trách nhiệm và sự chung tay của Nhân dân, doanh nghiệp, nhà hảo tâm."
        ]));
        P("b) Nguyên nhân của hạn chế", "h4");
        var kk = c.L("mt_khoKhan"); var kk2 = c.T("mt_khoKhanKhac"); if (kk2) kk.push(lowFirst(kk2));
        P("- Khách quan: " + (kk.length ? capFirst(kk.join("; ")) : "Khối lượng công việc lớn, nhiều nhiệm vụ đột xuất") + ".", "bullet");
        var cq = c.L("mt_nnChuQuan");
        P("- Chủ quan: " + (cq.length ? capFirst(cq.join("; ")) : "Công tác phối hợp, kiểm tra, đôn đốc có lúc chưa thường xuyên") + ".", "bullet");
      });

      /* Bài học */
      if (ky.lon) sec(2, "Bài học kinh nghiệm", function () {
        var bh = c.lines("mt_baiHoc");
        if (!bh.length) bh = c.pick([
          ["Bám sát sự lãnh đạo của cấp ủy, chủ động tham mưu, phối hợp chặt chẽ với chính quyền; lấy sự hài lòng của Nhân dân làm thước đo", "Chỉ tiêu phải được giao cụ thể đến từng tổ chức, chi hội, kiểm tra theo quý; số liệu quản lý theo nguyên tắc “đúng, đủ, sạch, sống”", "Phát huy vai trò Ban Công tác Mặt trận, người có uy tín; đổi mới phương thức hướng về cơ sở, ứng dụng chuyển đổi số"],
          ["Đoàn kết, thống nhất trong hành động giữa Mặt trận và các tổ chức thành viên là yếu tố quyết định", "Phân công rõ người, rõ việc, rõ trách nhiệm, rõ thời gian, rõ kết quả", "Coi trọng công tác nắm tình hình, lắng nghe ý kiến Nhân dân và chuyển đổi số trong quản lý số liệu"]
        ]);
        bh.forEach(function (s) { P("- " + capFirst(s) + ".", "bullet"); });
      });
    });

    /* ---------- Phương hướng ---------- */
    if (ky.lon) { cntH1 = 0; B.push({ t: "part", text: "Phần thứ hai" }); B.push({ t: "parttitle", text: "PHƯƠNG HƯỚNG, NHIỆM VỤ " + ky.toi.toUpperCase() }); }
    var thg = ky.thangToi;
    function co(m) { return thg.indexOf(m) >= 0; }
    sec(1, ky.lon ? "Nhiệm vụ trọng tâm" : "Phương hướng, nhiệm vụ " + ky.toi, function () {
      function ds(title, key, mau) {
        sec(2, title, function () {
          var l = c.lines(key);
          if (!l.length) l = mau;
          if (title === "Ủy ban MTTQ Việt Nam xã") l.forEach(function (s, i) { P("(" + (i + 1) + ") " + capFirst(s) + ".", "p"); });
          else l.forEach(function (s) { P("- " + capFirst(s) + ".", "bullet"); });
        });
      }
      var mt = [
        "Tiếp tục tuyên truyền, vận động Nhân dân thực hiện chủ trương, đường lối của Đảng, chính sách, pháp luật của Nhà nước và nhiệm vụ chính trị của địa phương; nắm chắc tình hình Nhân dân, kịp thời phản ánh ý kiến, kiến nghị của cử tri và Nhân dân",
        "Thực hiện tốt công tác giám sát, phản biện xã hội; phối hợp tổ chức tiếp xúc cử tri, đối thoại với Nhân dân; theo dõi, đôn đốc việc giải quyết kiến nghị sau giám sát và kiến nghị của cử tri",
        "Đẩy mạnh Cuộc vận động “Toàn dân đoàn kết xây dựng nông thôn mới, đô thị văn minh”, công tác an sinh xã hội, vận động Quỹ “Vì người nghèo”, hỗ trợ nhà Đại đoàn kết và mô hình sinh kế"
      ];
      if (co(1) || co(2)) mt.push("Vận động chăm lo Tết Nguyên đán cho hộ nghèo, cận nghèo, gia đình chính sách, hộ có hoàn cảnh khó khăn, bảo đảm mọi người, mọi nhà đều vui Xuân, đón Tết");
      if (co(11)) mt.push(c.K("Chỉ đạo 100% khu dân cư tổ chức Ngày hội Đại đoàn kết toàn dân tộc gắn với kỷ niệm Ngày truyền thống Mặt trận Tổ quốc Việt Nam (18/11)"));
      if (co(6) && !co(12)) mt.push("Tổ chức sơ kết công tác Mặt trận 6 tháng đầu năm".replace("6", c.K("6")));
      if (co(12)) mt.push("Tổ chức tổng kết công tác Mặt trận năm, xây dựng chương trình phối hợp và thống nhất hành động năm tiếp theo");
      mt.push("Củng cố, nâng cao chất lượng hoạt động của Ban Công tác Mặt trận, Ban Thanh tra nhân dân, Ban Giám sát đầu tư của cộng đồng; đẩy mạnh chuyển đổi số, duy trì fanpage và nền tảng “Mặt trận số”");
      ds("Ủy ban MTTQ Việt Nam xã", "mt_nhiemVuToi", mt);
      var nd = ["Tuyên truyền, vận động hội viên, nông dân thực hiện chủ trương của Đảng, chính sách, pháp luật của Nhà nước; nâng chất lượng sinh hoạt chi, tổ hội và phát triển hội viên", "đẩy mạnh phong trào nông dân thi đua sản xuất, kinh doanh giỏi, đoàn kết giúp nhau làm giàu và giảm nghèo bền vững; hướng dẫn phát triển kinh tế tập thể, liên kết tiêu thụ nông sản", "quản lý, sử dụng hiệu quả Quỹ Hỗ trợ nông dân và nguồn vốn ủy thác", "thực hiện tốt nhiệm vụ dân chủ, giám sát, phản biện xã hội, tiếp xúc cử tri, dân vận được Mặt trận phân công"];
      if (co(10)) nd.push(c.K("tổ chức các hoạt động kỷ niệm Ngày thành lập Hội Nông dân Việt Nam (14/10)"));
      ds("Hội Nông dân", "nd_nhiemVuToi", nd);
      var pn = ["Tuyên truyền, vận động hội viên, phụ nữ thực hiện tốt các phong trào thi đua, Cuộc vận động “Xây dựng gia đình 5 không, 3 sạch, 3 an”; củng cố chi, tổ hội, phát triển hội viên", "hỗ trợ phụ nữ phát triển kinh tế, khởi nghiệp, quản lý tốt nguồn vốn ủy thác; tuyên truyền bình đẳng giới, phòng, chống bạo lực gia đình", "thực hiện tốt công tác dân tộc, tôn giáo, dân chủ ở cơ sở, tiếp công dân, hòa giải ở cơ sở theo phân công của Mặt trận; hướng dẫn Hội Người cao tuổi hoạt động nền nếp"];
      if (co(3)) pn.push(c.K("tổ chức các hoạt động kỷ niệm Ngày Quốc tế Phụ nữ (08/3)"));
      if (co(10)) pn.push(c.K("tổ chức các hoạt động kỷ niệm Ngày thành lập Hội Liên hiệp Phụ nữ Việt Nam (20/10)"));
      ds("Hội Liên hiệp Phụ nữ", "pn_nhiemVuToi", pn);
      var dt = ["Tăng cường giáo dục chính trị, tư tưởng, đạo đức, lối sống cho đoàn viên, thanh thiếu nhi; nâng chất lượng sinh hoạt chi đoàn, phát triển đoàn viên, giới thiệu đoàn viên ưu tú cho Đảng", "tổ chức các hoạt động tình nguyện, hỗ trợ thanh niên khởi nghiệp, lập nghiệp; đẩy mạnh phong trào “Bình dân học vụ số”", "tham mưu triển khai các cuộc vận động, phong trào thi đua, xây dựng khu dân cư đoàn kết, an toàn, ấm no, hạnh phúc theo phân công của Mặt trận"];
      if (co(3)) dt.push(c.K("tổ chức Tháng Thanh niên, kỷ niệm Ngày thành lập Đoàn TNCS Hồ Chí Minh (26/3)"));
      if (co(6) || co(7)) dt.push("triển khai Chiến dịch thanh niên tình nguyện hè");
      ds("Đoàn TNCS Hồ Chí Minh", "dt_nhiemVuToi", dt);
      var ccb = ["Giáo dục chính trị, tư tưởng, giữ gìn và phát huy bản chất “Bộ đội Cụ Hồ”; tham gia bảo vệ nền tảng tư tưởng của Đảng, giữ gìn an ninh trật tự, hòa giải ở cơ sở", "giúp nhau phát triển kinh tế, giảm nghèo; quản lý tốt nguồn vốn ủy thác, giảm nợ quá hạn; phát triển hội viên", "tham mưu thực hiện công tác an sinh xã hội, Quỹ “Vì người nghèo”, nhà Đại đoàn kết, đối ngoại nhân dân, quốc phòng - an ninh theo phân công của Mặt trận; hướng dẫn Hội Chữ thập đỏ hoạt động nền nếp"];
      if (co(7)) ccb.push(c.K("tham gia các hoạt động đền ơn đáp nghĩa nhân kỷ niệm Ngày Thương binh - Liệt sĩ (27/7)"));
      if (co(12)) ccb.push(c.K("tổ chức kỷ niệm Ngày truyền thống Hội Cựu chiến binh Việt Nam (06/12) và Ngày thành lập Quân đội nhân dân Việt Nam (22/12)"));
      ds("Hội Cựu chiến binh", "ccb_nhiemVuToi", ccb);
    });

    /* ---------- Kiến nghị ---------- */
    sec(1, "Kiến nghị, đề xuất", function () {
      var a = c.lines("mt_knDangUy"), b = c.lines("mt_knCapTren");
      function noi(arr) { return arr.map(function (x, i) { return i ? lowFirst(x) : capFirst(x); }).join("; "); }
      if (a.length) P("- Đối với Đảng ủy, Ủy ban nhân dân xã: " + noi(a) + ".", "bullet");
      if (b.length) P("- Đối với Ủy ban MTTQ Việt Nam cấp trên: " + noi(b) + ".", "bullet");
    });

    var tenBC = ky.loai === "nam" ? "Báo cáo tổng kết" : (ky.lon ? "Báo cáo sơ kết" : "Báo cáo kết quả");
    P(c.pick([
      "Trên đây là " + lowFirst(tenBC) + " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + ", phương hướng, nhiệm vụ " + ky.toi + " của Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + "./.",
      "Trên đây là " + lowFirst(tenBC) + " " + ky.ten + " và phương hướng, nhiệm vụ " + ky.toi + " của Mặt trận và các tổ chức chính trị - xã hội xã " + xa + "./."
    ]));
    B.push({ t: "sign" });

    return { blocks: B, ctx: c, ky: ky };
  }

  /* ================= TỰ KIỂM TRA ================= */
  var LOI_TRINH_BAY = [
    { re: / {2,}/g, to: " ", msg: "Thừa khoảng trắng" },
    { re: / +([,.;:)])/g, to: "$1", msg: "Khoảng trắng trước dấu câu" },
    { re: /\( +/g, to: "(", msg: "Khoảng trắng sau dấu mở ngoặc" },
    { re: /([,;])(?=[^\s\d"”’)])/g, to: "$1 ", msg: "Thiếu khoảng trắng sau dấu câu" },
    { re: /;\s*\./g, to: ".", msg: "Dấu ;. thừa" },
    { re: /,\s*\./g, to: ".", msg: "Dấu ,. thừa" },
    { re: /\.\s*\./g, to: ".", msg: "Hai dấu chấm liền nhau" },
    { re: /\(\s*\)/g, to: "", msg: "Ngoặc rỗng" },
    { re: /;\s*;/g, to: ";", msg: "Hai dấu chấm phẩy liền nhau" },
    { re: /\b(\S+) \1\b/gi, to: "$1", msg: "Lặp từ liền nhau", only: /\b(của|và|các|với|trong|được|đã|là)\b/i },
    { re: /"([^"]*)"/g, to: "“$1”", msg: "Chuẩn hóa dấu ngoặc kép theo thể thức" },
    { re: / (\d+) %/g, to: " $1%", msg: "Khoảng trắng trước %" }
  ];
  function bocTach(text, giuSoDau) {
    /* bỏ số thứ tự đầu đề mục, bỏ phần trong ngoặc kép (tên phong trào, mô hình) */
    var t = String(text || "");
    if (!giuSoDau) t = t.replace(/^\s*(?:[IVX]+\.\s|\d+\.\s|[a-zđ]\)\s|\(\d+\)\s|-\s)/, "");
    t = t.replace(/“[^”]*”/g, " ").replace(/"[^"]*"/g, " ");
    var out = [];
    t.replace(/\d+(?:[.,]\d+)*/g, function (tok, idx) {
      /* bỏ số trong ký hiệu văn bản như 35-NQ/TW, 58/BC-MTTQ */
      var after = t.slice(idx + tok.length, idx + tok.length + 3);
      out.push({ tok: tok, v: parseVN(tok), kyHieu: /^-[A-ZĐ]/.test(after) || /^\/[A-ZĐ]/.test(after) });
      return tok;
    });
    return out;
  }
  function kiemTra(blocks, data, ctx, opt) {
    opt = opt || {};
    var issues = [];
    var allowed = ctx.allowed;
    var all = [];
    blocks.forEach(function (b, i) {
      if (!b) return;
      if (b.t === "table") { (b.rows || []).forEach(function (r) { r.slice(2).forEach(function (cel) { bocTach(cel, true).forEach(function (n) { all.push(n.v); var key = String(Math.round(n.v * 1e6) / 1e6); if (!allowed[key]) issues.push({ muc: "loi", loai: "Số liệu không có nguồn", msg: "Số \"" + n.tok + "\" trong bảng không có nguồn.", block: i }); }); }); }); return; }
      if (!b.text) return;
      var nums = bocTach(b.text);
      nums.forEach(function (n) {
        all.push(n.v);
        if (n.kyHieu) return;
        var key = String(Math.round(n.v * 1e6) / 1e6);
        if (!allowed[key]) issues.push({ muc: "loi", loai: "Số liệu không có nguồn", msg: "Số \"" + n.tok + "\" không có trong số liệu nhập vào hoặc phép tính của robot.", block: i });
        if (/^\d+\.\d{1,2}$/.test(n.tok) || /^\d+\.\d{4,}$/.test(n.tok)) issues.push({ muc: "canh_bao", loai: "Cách viết số", msg: "Số \"" + n.tok + "\" dùng dấu chấm thập phân; văn bản tiếng Việt dùng dấu phẩy.", block: i });
      });
      if (b.t === "p" || b.t === "bullet") {
        LOI_TRINH_BAY.forEach(function (r) {
          var m = b.text.match(r.re);
          if (m && (!r.only || m.some(function (x) { return r.only.test(x); }))) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: r.msg + " (" + m.length + " chỗ)", block: i, fix: true });
        });
        if (!/[.:]$|\.\/\.$/.test(b.text.trim())) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: "Đoạn chưa kết thúc bằng dấu chấm", block: i, fix: true });
        if (/^[a-zđàáảãạâầấẩẫậăằắẳẵặèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/.test(b.text.replace(/^- /, ""))) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: "Đầu đoạn chưa viết hoa", block: i, fix: true });
        if (b.text.length > 1400) issues.push({ muc: "goi_y", loai: "Văn phong", msg: "Đoạn văn dài (" + b.text.length + " ký tự), có thể tách đoạn cho dễ đọc", block: i });
      }
    });
    /* Đối chiếu ngược: số liệu nhập vào đã có trong báo cáo chưa */
    var set = {}; all.forEach(function (v) { set[String(Math.round(v * 1e6) / 1e6)] = true; });
    Object.keys(data).forEach(function (k) {
      var f = FIELD_INDEX[k]; if (!f) return;
      if (f.L && !ctx.ky.lon) return;
      if (f.type === "n" || f.type === "p") {
        var v = toNum(data[k]); if (v === null || v === 0) return;
        var s = parseVN(fmtNum(v, false));
        if (!set[String(Math.round(s * 1e6) / 1e6)]) issues.push({ muc: ctx.full ? "canh_bao" : "goi_y", loai: "Bỏ sót số liệu", msg: "Ô \"" + f.t + "\" (" + tenToChuc(f.org) + ") = " + fmtNum(v, false) + (f.u ? " " + f.u : "") + " chưa thể hiện trong báo cáo.", key: k });
      } else if (f.type !== "list") {
        var x = data[k]; var co = Array.isArray(x) ? x.length : clean(x);
        if (co && !ctx.used[k]) issues.push({ muc: "canh_bao", loai: "Bỏ sót nội dung", msg: "Ô \"" + f.t + "\" (" + tenToChuc(f.org) + ") đã nhập nhưng chưa đưa vào báo cáo.", key: k });
      }
    });
    /* Cấu trúc */
    var co = function (re) { return blocks.some(function (b) { return b && b.text && re.test(b.text); }); };
    if (!co(/^I\. /)) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Thiếu mục I của báo cáo." });
    if (!co(/ĐÁNH GIÁ CHUNG/)) issues.push({ muc: "canh_bao", loai: "Cấu trúc", msg: "Thiếu phần Đánh giá chung." });
    if (!co(/PHƯƠNG HƯỚNG|NHIỆM VỤ TRỌNG TÂM/)) issues.push({ muc: "canh_bao", loai: "Cấu trúc", msg: "Thiếu phần phương hướng, nhiệm vụ." });
    if (!co(/\.\/\.$/)) issues.push({ muc: "trinh_bay", loai: "Thể thức", msg: "Thiếu ký hiệu kết thúc văn bản \"./.\"" });
    /* Số thứ tự đề mục */
    var la = 0, so = 0;
    blocks.forEach(function (b) {
      if (!b) return;
      if (b.t === "part") { la = 0; so = 0; }
      if (b.t === "h1") { la++; so = 0; var exp = LA_MA[la] + ". "; if (b.text.indexOf(exp) !== 0) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Số thứ tự đề mục lớn chưa liên tục: \"" + b.text.slice(0, 30) + "\"" }); }
      if (b.t === "h2") { so++; if (b.text.indexOf(so + ". ") !== 0) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Số thứ tự đề mục chưa liên tục: \"" + b.text.slice(0, 30) + "\"" }); }
    });
    return issues;
  }
  function tuSua(blocks) {
    var n = 0;
    blocks.forEach(function (b) {
      if (b && b.text && /^h[1-4]$/.test(b.t) && /"/.test(b.text)) { b.text = b.text.replace(/"([^"]*)"/g, "“$1”"); n++; return; }
      if (!b || !b.text || (b.t !== "p" && b.t !== "bullet")) return;
      var t = b.text, o = t;
      LOI_TRINH_BAY.forEach(function (r) {
        if (r.only) t = t.replace(r.re, function (m, w) { return r.only.test(m) ? w : m; });
        else t = t.replace(r.re, r.to);
      });
      t = t.trim();
      var body = t.replace(/^- /, "");
      body = capFirst(body);
      t = (t.indexOf("- ") === 0 ? "- " : "") + body;
      if (!/[.:]$|\.\/\.$/.test(t)) t += ".";
      if (t !== o) { b.text = t; n++; }
    });
    return n;
  }

  /* ================= KIỂM TRA LOGIC SỐ LIỆU ================= */
  function tenToChuc(id) { for (var i = 0; i < SCHEMA.length; i++) if (SCHEMA[i].id === id) return SCHEMA[i].ngan; return id; }
  function quyTac(data, cfg) {
    var d = data, out = [], soAp = Number((cfg || {}).soAp) || 9;
    function v(k) { return toNum(d[k]); }
    function ten(k) { return FIELD_INDEX[k] ? FIELD_INDEX[k].t : k; }
    function add(muc, msg, keys) { out.push({ muc: muc, loai: "Logic số liệu", msg: msg, keys: keys, org: FIELD_INDEX[keys[0]] ? FIELD_INDEX[keys[0]].org : "" }); }
    function le(a, b, muc) { var x = v(a), y = v(b); if (x !== null && y !== null && x > y) add(muc || "loi", "\"" + ten(a) + "\" (" + fmtNum(x) + ") lớn hơn \"" + ten(b) + "\" (" + fmtNum(y) + ").", [a, b]); }
    le("gs_chuTri", "gs_tong"); le("gs_knGQ", "gs_kn"); le("tx_daTL", "tx_yKien");
    var gc = (v("tx_giaiTrinh") || 0) + (v("tx_chuyen") || 0); if (v("tx_yKien") !== null && gc > v("tx_yKien")) add("canh_bao", "Tổng nội dung giải trình và chuyển cấp (" + fmtNum(gc) + ") lớn hơn số ý kiến cử tri (" + fmtNum(v("tx_yKien")) + ") - kiểm tra lại nếu một ý kiến có nhiều nội dung.", ["tx_giaiTrinh", "tx_chuyen", "tx_yKien"]);
    le("dc_donChuyen", "dc_donNhan"); le("dc_donGQ", "dc_donNhan"); le("dc_hgThanh", "dc_hgVu"); le("ccb_hgThanh", "ccb_hgVu");
    le("nd_tapHuanKT", "nd_ttCuoc"); le("nd_ttChuTri", "nd_ttCuoc"); le("pn_ttChuTri", "pn_ttCuoc"); le("dt_ttChuTri", "dt_ttCuoc"); le("ccb_ttChuTri", "ccb_ttCuoc"); le("as_hocBong", "as_quaPhan"); le("ccb_hvDangVien", "ccb_hvTong");
    le("dt_ketNapDang", "dt_gtDang", "canh_bao"); le("nd_quyGNHo", "nd_quyDuNoHo", "canh_bao");
    [["nd_hvMoi", "nd_hvTong"], ["pn_hvMoi", "pn_hvTong"], ["dt_dvMoi", "dt_dvTong"], ["ccb_hvMoi", "ccb_hvTong"], ["nct_hvMoi", "nct_hvTong"], ["ctd_hvMoi", "ctd_hvTong"],
     ["nd_hvTong", "nd_doiTuong"], ["pn_hvTong", "pn_doiTuong"], ["ccb_hvTong", "ccb_doiTuong"], ["dt_dvTong", "dt_thanhNien"], ["dt_hlhtnTong", "dt_thanhNien"]].forEach(function (p) { le(p[0], p[1]); });
    [["nd_ttLuot", "nd_ttCuoc"], ["pn_ttLuot", "pn_ttCuoc"], ["dt_ttLuot", "dt_ttCuoc"], ["ccb_ttLuot", "ccb_ttCuoc"], ["pt_ttLuot", "pt_ttCuoc"], ["tx_luot", "tx_cuoc"], ["dv_doiThoaiLuot", "dv_doiThoai"],
     ["pt_vsmtLuot", "pt_vsmtCuoc"], ["pt_kdcLuot", "pt_kdcCuoc"], ["pt_hvnLuot", "pt_hvnCuoc"], ["pt_bdhvsLuot", "pt_bdhvsCuoc"], ["dn_ttLuot", "dn_ttCuoc"], ["nct_ttLuot", "nct_ttCuoc"], ["ccb_tuanTraLuot", "ccb_tuanTra"], ["mt_hnCapTrenLuot", "mt_hnCapTren"]].forEach(function (p) {
      var a = v(p[0]), b = v(p[1]); if (a !== null && b !== null && a < b) add("canh_bao", "Số lượt \"" + ten(p[0]) + "\" (" + fmtNum(a) + ") nhỏ hơn số cuộc (" + fmtNum(b) + ").", p);
      if (a !== null && a > 0 && b === null) add("goi_y", "Đã nhập số lượt nhưng chưa nhập số cuộc của \"" + ten(p[1]) + "\".", [p[1]]);
    });
    [["nd_quaGiaTri", "nd_quaPhan"], ["pn_quaGiaTri", "pn_quaPhan"], ["dt_quaGiaTri", "dt_quaPhan"], ["ccb_quaGiaTri", "ccb_quaPhan"], ["as_quaGiaTri", "as_quaPhan"], ["nct_quaGiaTri", "nct_quaPhan"], ["ctd_quaGiaTri", "ctd_quaPhan"],
     ["as_nhaGT", "as_nhaMoi"], ["ccb_ntddGT", "ccb_ntddMoi"], ["qp_hauPhuongGT", "qp_hauPhuong"], ["dn_bienDaoGT", "dn_bienDao"], ["dt_congTrinhGT", "dt_congTrinh"], ["nd_congTrinhGT", "nd_congTrinh"], ["as_sinhKeGT", "as_sinhKe"]].forEach(function (p) {
      var g = v(p[0]), s = v(p[1]); var s2 = p[0] === "as_nhaGT" ? v("as_nhaSua") : (p[0] === "ccb_ntddGT" ? v("ccb_ntddSua") : null);
      if (g !== null && g > 0 && !(s > 0) && !(s2 > 0)) add("canh_bao", "Có \"" + ten(p[0]) + "\" nhưng chưa nhập số lượng \"" + ten(p[1]) + "\".", [p[1], p[0]]);
    });
    [["Hội Nông dân", "nd_hvDauKy", "nd_hvMoi", "nd_hvXoa", null, "nd_hvTong"], ["Hội Liên hiệp Phụ nữ", "pn_hvDauKy", "pn_hvMoi", "pn_hvXoa", null, "pn_hvTong"],
     ["Đoàn Thanh niên", "dt_dvDauKy", "dt_dvMoi", "dt_dvXoa", "dt_dvTruongThanh", "dt_dvTong"], ["Hội Cựu chiến binh", "ccb_hvDauKy", "ccb_hvMoi", null, null, "ccb_hvTong"]].forEach(function (r) {
      var dk = v(r[1]), tg = v(r[5]); if (dk === null || tg === null) return;
      var tinh = dk + (v(r[2]) || 0) - (r[3] ? (v(r[3]) || 0) : 0) - (r[4] ? (v(r[4]) || 0) : 0);
      if (Math.abs(tinh - tg) > 0.001) add("canh_bao", r[0] + ": đầu kỳ (" + fmtNum(dk) + ") + phát triển mới - xóa tên" + (r[4] ? " - trưởng thành" : "") + " = " + fmtNum(tinh) + ", khác tổng số hiện nay (" + fmtNum(tg) + "). Kiểm tra lại hoặc bổ sung số giảm khác (chuyển đi, từ trần...).", [r[5], r[1]]);
    });
    var dk = v("mt_vnnDauKy") || 0, vd = v("mt_vnnVanDong") || 0, chi = v("mt_vnnChi");
    if (chi !== null && chi > dk + vd) add("loi", "Quỹ \"Vì người nghèo\": số chi (" + fmtNum(chi) + ") lớn hơn số dư đầu kỳ cộng vận động (" + fmtNum(dk + vd) + ").", ["mt_vnnChi"]);
    Object.keys(d).forEach(function (k) {
      var f = FIELD_INDEX[k]; if (!f || (f.type !== "n" && f.type !== "p")) return;
      var x = v(k); if (x === null) { if (clean(d[k]) && typeof d[k] === "string") add("loi", "\"" + f.t + "\" không phải là số (" + d[k] + ").", [k]); return; }
      if (x < 0) add("loi", "\"" + f.t + "\" là số âm.", [k]);
      if (f.type === "p" && x > 100) add("loi", "\"" + f.t + "\" vượt quá 100%.", [k]);
      if (/QuaHan|Khoanh/.test(k) && x > 3) add("canh_bao", "\"" + f.t + "\" = " + fmtNum(x) + "% là khá cao, kiểm tra lại.", [k]);
      var mx = f.max === "soAp" ? soAp : f.max; if (mx && x > mx) add("loi", "\"" + f.t + "\" (" + fmtNum(x) + ") vượt quá tổng số " + (f.max === "soAp" ? "ấp (" + soAp + ")" : String(mx)) + ".", [k]);
      if (f.type === "n" && NOPAD.indexOf(f.u) < 0 && Math.round(x) !== x) add("canh_bao", "\"" + f.t + "\" là số đếm nhưng có phần lẻ (" + fmtNum(x) + ").", [k]);
    });
    return out;
  }

  /* ================= CÂU LỆNH GỬI AI KHÁC ================= */
  function anDanh(s) {
    return String(s)
      .replace(/\b0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}\b/g, "[đã ẩn số điện thoại]")
      .replace(/\b\d{9,12}\b/g, "[đã ẩn số định danh]")
      .replace(/\b(hộ|ông|bà|anh|chị|cháu|em|gia đình)\s+((?:[A-ZĐÀ-Ỹ][a-zà-ỹđ]*\s?){1,4})/g, function (m, a) { return a + " [đã ẩn danh] "; });
  }
  function cauLenhAI(text) {
    return "Bạn là chuyên viên tổng hợp văn bản hành chính của Mặt trận Tổ quốc Việt Nam cấp xã.\n" +
      "Nhiệm vụ: biên tập lại bản báo cáo dưới đây cho mạch lạc, súc tích, chặt chẽ, đúng văn phong hành chính.\n" +
      "YÊU CẦU BẮT BUỘC:\n" +
      "1. Giữ nguyên TẤT CẢ con số, tỷ lệ, đơn vị tính, tên văn bản, tên phong trào. Không làm tròn, không đổi đơn vị, không thêm số liệu mới.\n" +
      "2. Không thêm thông tin, sự kiện, đánh giá không có trong bản gốc; không lấy số liệu từ bên ngoài.\n" +
      "3. Giữ nguyên hệ thống đề mục (I, II, 1, 2, a, b) và thứ tự các phần.\n" +
      "4. Viết số kiểu Việt Nam: dấu chấm phân cách hàng nghìn, dấu phẩy thập phân (ví dụ 1.408,2).\n" +
      "5. Chỉ trả về nội dung báo cáo đã biên tập, mỗi đoạn một dòng, không giải thích thêm.\n\n" +
      "BẢN BÁO CÁO:\n" + anDanh(text);
  }

  /* ================= CỘNG DỒN SỐ LIỆU CÁC THÁNG ================= */
  function congDon(dsThang) {
    /* dsThang: mảng {thang, values} đã sắp xếp tăng dần theo tháng */
    var out = {};
    dsThang.forEach(function (t, idx) {
      Object.keys(t.values || {}).forEach(function (k) {
        var f = FIELD_INDEX[k], x = t.values[k]; if (!f) return;
        if (x === null || x === undefined || x === "" || (Array.isArray(x) && !x.length)) return;
        if (f.type === "list") { out[k] = x; return; }
        if (f.type === "m") { var a = out[k] || []; x.forEach(function (o) { if (a.indexOf(o) < 0) a.push(o); }); out[k] = a; return; }
        if (f.type === "t" || f.type === "tt" || f.type === "s") {
          if (f.kieu === "ton" || f.type === "s") { out[k] = x; return; }
          var cu = out[k] ? String(out[k]).split("\n") : []; String(x).split("\n").forEach(function (l) { if (l.trim() && cu.indexOf(l) < 0) cu.push(l); }); out[k] = cu.join("\n"); return;
        }
        var n = toNum(x); if (n === null) return;
        if (f.kieu === "ton") out[k] = n;
        else if (f.kieu === "max") out[k] = Math.max(out[k] || 0, n);
        else if (f.kieu === "dau") { if (out[k] === undefined) out[k] = n; }
        else out[k] = Math.round(((out[k] || 0) + n) * 1000) / 1000;
      });
    });
    return out;
  }

  return {
    congDon: congDon,
    viet: viet, kiemTra: kiemTra, tuSua: tuSua, quyTac: quyTac, kyInfo: kyInfo,
    toNum: toNum, fmtNum: fmtNum, parseVN: parseVN, bocTach: bocTach, cauLenhAI: cauLenhAI, anDanh: anDanh, tenToChuc: tenToChuc, LA_MA: LA_MA
  };
})();

/* ==========================================================
   XUẤT FILE WORD (.docx) KHÔNG CẦN MẠNG
   Thể thức: A4, lề trên/dưới 2 cm, trái 3 cm, phải 2 cm,
   Times New Roman 14, số trang ở giữa phía trên từ trang 2.
   ========================================================== */
var DOCX = (function () {
  var CRC = (function () { var c, t = []; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = -1; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5);
    var parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = utf8(f.name), data = typeof f.data === "string" ? utf8(f.data) : f.data, crc = crc32(data);
      var lh = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(lh), name, data);
      var ch = [].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(tm), u16(dt), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off));
      central.push(new Uint8Array(ch), name);
      off += lh.length + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, a) { return s + a.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(off), u16(0)));
    var all = parts.concat(central, [end]), total = all.reduce(function (s, a) { return s + a.length; }, 0);
    var out = new Uint8Array(total), p = 0;
    all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function R(text, o) {
    o = o || {};
    var pr = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.b ? "<w:b/>" : "") + (o.i ? "<w:i/>" : "") + (o.u ? '<w:u w:val="single"/>' : "") + '<w:sz w:val="' + (o.sz || 28) + '"/><w:szCs w:val="' + (o.sz || 28) + '"/>';
    return "<w:r><w:rPr>" + pr + '</w:rPr><w:t xml:space="preserve">' + esc(text) + "</w:t></w:r>";
  }
  function Pa(runs, o) {
    o = o || {};
    var pr = "";
    if (o.keep) pr += "<w:keepNext/>";
    if (o.line) pr += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>';
    pr += '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after === undefined ? 0 : o.after) + '" w:line="' + (o.lh || 264) + '" w:lineRule="auto"/>';
    if (o.ind) pr += '<w:ind w:left="' + (o.ind.l || 0) + '" w:right="' + (o.ind.r || 0) + '" w:firstLine="' + (o.ind.f || 0) + '"/>';
    pr += '<w:jc w:val="' + (o.jc || "both") + '"/>';
    return "<w:p><w:pPr>" + pr + "</w:pPr>" + (Array.isArray(runs) ? runs.join("") : runs || "") + "</w:p>";
  }
  function cell(w, inner, o) {
    o = o || {};
    var b = o.border ? '<w:tcBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/></w:tcBorders>' : "";
    return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + b + (o.vc ? '<w:vAlign w:val="center"/>' : "") + "</w:tcPr>" + inner + "</w:tc>";
  }
  function table(widths, rowsXml, borders) {
    var grid = widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join("");
    var tb = borders ? '<w:tblBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/></w:tblBorders>'
      : '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
    var sum = widths.reduce(function (a, b) { return a + b; }, 0);
    return '<w:tbl><w:tblPr><w:tblW w:w="' + sum + '" w:type="dxa"/><w:jc w:val="center"/>' + tb + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + grid + "</w:tblGrid>" + rowsXml.join("") + "</w:tbl>";
  }
  var TW = 9071; /* bề rộng vùng chữ: 21 - 3 - 2 cm */
  var IND = 567;

  function build(blocks, meta) {
    meta = meta || {};
    var body = [];
    blocks.forEach(function (b) {
      if (!b) return;
      var t = b.text || "";
      switch (b.t) {
        case "header": {
          var L = [Pa(R("ỦY BAN MTTQ VIỆT NAM", { sz: 26 }), { jc: "center" }),
            Pa(R("XÃ " + String(meta.tenXa || "").toUpperCase(), { sz: 26 }), { jc: "center" }),
            Pa(R(meta.coQuan || "BAN THƯỜNG TRỰC", { sz: 26, b: true }), { jc: "center" }),
            Pa("", { jc: "center", line: true, ind: { l: 1250, r: 1250 }, after: 120 }),
            Pa(R("Số: " + (meta.soVB || "      /BC-MTTQ-BTT"), { sz: 26 }), { jc: "center" })].join("");
          var Rr = [Pa(R("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", { sz: 26, b: true }), { jc: "center" }),
            Pa(R("Độc lập - Tự do - Hạnh phúc", { sz: 28, b: true }), { jc: "center" }),
            Pa("", { jc: "center", line: true, ind: { l: 1150, r: 1150 }, after: 240 }),
            Pa(R(meta.diaDanhNgay || "", { sz: 28, i: true }), { jc: "center" })].join("");
          body.push(table([3600, 5600], ["<w:tr>" + cell(3600, L) + cell(5600, Rr) + "</w:tr>"], false));
          break;
        }
        case "title": body.push(Pa(R(t, { b: true }), { jc: "center", before: 360 })); break;
        case "subtitle": body.push(Pa(R(t, { b: true }), { jc: "center" })); break;
        case "rule": body.push(Pa("", { jc: "center", line: true, ind: { l: 3300, r: 3300 }, after: 240 })); break;
        case "part": body.push(Pa(R(t, { b: true }), { jc: "center", before: 240, keep: true })); break;
        case "parttitle": body.push(Pa(R(t, { b: true }), { jc: "center", after: 120, keep: true })); break;
        case "h1": body.push(Pa(R(t, { b: true }), { ind: { f: IND }, before: 120, after: 60, keep: true })); break;
        case "h2": body.push(Pa(R(t, { b: true }), { ind: { f: IND }, before: 60, after: 60, keep: true })); break;
        case "h3": body.push(Pa(R(t, { b: true, i: true }), { ind: { f: IND }, before: 60, after: 60, keep: true })); break;
        case "h4": body.push(Pa(R(t, { i: true }), { ind: { f: IND }, before: 60, after: 60, keep: true })); break;
        case "tabletitle": body.push(Pa(R(t, { b: true }), { jc: "center", before: 120, after: 60, keep: true })); break;
        case "table": {
          var ws = b.widths.map(function (p) { return Math.round(TW * p / 100); });
          var rows = [];
          rows.push("<w:tr><w:trPr><w:tblHeader/></w:trPr>" + b.head.map(function (h, i) { return cell(ws[i], Pa(R(h, { sz: 22, b: true }), { jc: "center", lh: 240 }), { border: true, vc: true }); }).join("") + "</w:tr>");
          b.rows.forEach(function (r, ri) {
            var last = ri === b.rows.length - 1 && /Tổng/.test(r[1]);
            rows.push("<w:tr>" + r.map(function (x, i) { return cell(ws[i], Pa(R(x, { sz: 24, b: last }), { jc: i === 1 ? "left" : "center", lh: 240 }), { border: true, vc: true }); }).join("") + "</w:tr>");
          });
          body.push(table(ws, rows, true));
          body.push(Pa("", { after: 60 }));
          break;
        }
        case "sign": {
          var nn = (meta.noiNhan || []).map(function (x, i, a) { return Pa(R("- " + x.replace(/[;.]\s*$/, "") + (i === a.length - 1 ? "." : ";"), { sz: 22 }), { jc: "left", lh: 240 }); });
          var left = Pa(R("Nơi nhận:", { sz: 24, b: true, i: true }), { jc: "left", before: 240 }) + nn.join("");
          var lines = meta.kyThay ? ["TM. BAN THƯỜNG TRỰC", "KT. CHỦ TỊCH", "PHÓ CHỦ TỊCH"] : ["TM. BAN THƯỜNG TRỰC", "CHỦ TỊCH"];
          var right = Pa(R(lines[0], { b: true }), { jc: "center", before: 240 }) + lines.slice(1).map(function (x) { return Pa(R(x, { b: true }), { jc: "center" }); }).join("") +
            Pa("", {}) + Pa("", {}) + Pa("", {}) + Pa("", {}) + Pa(R(meta.nguoiKy || "", { b: true }), { jc: "center" });
          body.push(table([4300, 4900], ["<w:tr><w:trPr><w:cantSplit/></w:trPr>" + cell(4300, left) + cell(4900, right) + "</w:tr>"], false));
          break;
        }
        case "bullet":
        case "p":
        default:
          body.push(Pa(R(t), { ind: { f: IND }, before: 60, after: 60, keep: /\.\/\.$/.test(t) }));
      }
    });
    var sect = '<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr>';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + body.join("") + sect + "</w:body></w:document>";
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
    var header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:t>2</w:t></w:r><w:r><w:rPr><w:sz w:val="26"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>';
    var settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    var drels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>';
    return zip([
      { name: "[Content_Types].xml", data: ct },
      { name: "_rels/.rels", data: rels },
      { name: "word/document.xml", data: doc },
      { name: "word/_rels/document.xml.rels", data: drels },
      { name: "word/styles.xml", data: styles },
      { name: "word/settings.xml", data: settings },
      { name: "word/header1.xml", data: header }
    ]);
  }
  return { build: build, zip: zip };
})();

/* ================= PHẦN MÁY CHỦ ================= */
var TZ = "Asia/Ho_Chi_Minh";
var TEN_TO_CHUC = { MT: "Ủy ban MTTQ xã", ND: "Hội Nông dân", PN: "Hội Liên hiệp Phụ nữ", DT: "Đoàn Thanh niên", CCB: "Hội Cựu chiến binh" };
var MIME_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function thuocTinh_() { return PropertiesService.getScriptProperties(); }
function bang_() {
  var id = thuocTinh_().getProperty("SHEET_ID");
  if (!id) throw new Error("Chưa cài đặt. Hãy chạy hàm caiDat().");
  return SpreadsheetApp.openById(id);
}
function trang_(ten) { return bang_().getSheetByName(ten); }
function maNgauNhien_(n, chuSo) {
  var kt = chuSo ? "0123456789" : "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
  for (var i = 0; i < n; i++) s += kt.charAt(Math.floor(Math.random() * kt.length));
  if (chuSo && s.charAt(0) === "0") s = String(1 + Math.floor(Math.random() * 9)) + s.slice(1);
  return s;
}
function dungMa_(luu, nhap) {
  var a = String(luu == null ? "" : luu).trim(), b = String(nhap == null ? "" : nhap).trim();
  if (!a || !b) return false;
  if (/^\d+$/.test(a) && /^\d+$/.test(b)) return a.replace(/^0+/, "") === b.replace(/^0+/, "");
  return a.toUpperCase() === b.toUpperCase();
}
function cauHinh_() {
  var v = trang_("CAU_HINH").getDataRange().getValues(), c = {};
  for (var i = 1; i < v.length; i++) if (v[i][0]) c[String(v[i][0]).trim()] = v[i][1];
  return c;
}
function nhatKy_(viec, chiTiet) {
  try { trang_("NHAT_KY").appendRow([Utilities.formatDate(new Date(), TZ, "dd/MM/yyyy HH:mm:ss"), viec, String(chiTiet || "").slice(0, 45000)]); } catch (e) { }
}
function kyKey_(k) { return k.loai + "-" + ((k.loai === "thang" || k.loai === "quy") ? Number(k.so) : 0) + "-" + Number(k.nam); }
function traVe_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- Cài đặt lần đầu ---------- */
function caiDat() {
  var p = thuocTinh_(), ss;
  if (p.getProperty("SHEET_ID")) ss = SpreadsheetApp.openById(p.getProperty("SHEET_ID"));
  else { ss = SpreadsheetApp.create("ROBOT BÁO CÁO MTTQ - SỐ LIỆU CHUNG"); p.setProperty("SHEET_ID", ss.getId()); }
  ss.setSpreadsheetTimeZone(TZ);
  function tao(ten, dau) {
    var sh = ss.getSheetByName(ten);
    if (!sh) { sh = ss.insertSheet(ten); sh.appendRow(dau); sh.setFrozenRows(1); sh.getRange(1, 1, 1, dau.length).setFontWeight("bold").setBackground("#fbeceb"); }
    return sh;
  }
  tao("SO_LIEU", ["Mã kỳ", "Loại kỳ", "Số kỳ", "Năm", "Tổ chức", "Người nhập", "Cập nhật", "Số liệu (JSON)"]);
  var ch = tao("CAU_HINH", ["Khóa", "Giá trị", "Ghi chú"]);
  tao("NHAT_KY", ["Thời gian", "Việc", "Chi tiết"]);
  var mac = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1"); if (mac && ss.getSheets().length > 1) ss.deleteSheet(mac);
  var co = {}; var v = ch.getDataRange().getValues(); for (var i = 1; i < v.length; i++) co[v[i][0]] = true;
  function them(k, val, ghi) { if (!co[k]) ch.appendRow([k, val, ghi || ""]); }
  them("MA_QUAN_TRI", maNgauNhien_(8), "Mã của người tổng hợp để tải toàn bộ số liệu");
  them("MA_MT", maNgauNhien_(6, true), "Mã nhập liệu: Ủy ban MTTQ xã");
  them("MA_ND", maNgauNhien_(6, true), "Mã nhập liệu: Hội Nông dân");
  them("MA_PN", maNgauNhien_(6, true), "Mã nhập liệu: Hội Liên hiệp Phụ nữ");
  them("MA_DT", maNgauNhien_(6, true), "Mã nhập liệu: Đoàn Thanh niên");
  them("MA_CCB", maNgauNhien_(6, true), "Mã nhập liệu: Hội Cựu chiến binh");
  them("EMAIL_NHAN", Session.getEffectiveUser().getEmail(), "Thư nhận báo cáo; nhiều địa chỉ cách nhau dấu phẩy");
  them("TEN_XA", "Trường Khánh", "");
  them("SO_AP", 9, "");
  them("NGUOI_KY", "Nguyễn Hòa Hợp", "");
  them("NOI_NHAN", "Ban Thường trực UBMTTQ Việt Nam thành phố\nThường trực Đảng ủy\nThường trực HĐND, UBND xã\nVăn phòng Đảng ủy\nCác tổ chức thành viên\nBan Công tác Mặt trận các ấp\nLưu: VT, MTTQ", "Mỗi dòng một nơi");
  ch.autoResizeColumns(1, 3);
  if (!p.getProperty("FOLDER_ID")) p.setProperty("FOLDER_ID", DriveApp.createFolder("ROBOT BÁO CÁO MTTQ - BÁO CÁO").getId());
  ScriptApp.getProjectTriggers().forEach(function (t) { if (["baoCaoNgay9", "nhacNgay7"].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("nhacNgay7").timeBased().onMonthDay(7).atHour(7).inTimezone(TZ).create();
  ScriptApp.newTrigger("baoCaoNgay9").timeBased().onMonthDay(9).atHour(6).inTimezone(TZ).create();
  nhatKy_("Cài đặt", "Trang tính: " + ss.getUrl());
  Logger.log("Đã cài đặt. Trang tính: " + ss.getUrl());
  return ss.getUrl();
}

/* ---------- Nhận và trả số liệu ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === "ping") return traVe_({ ok: true, ten: "Robot báo cáo MTTQ xã " + cauHinh_().TEN_XA });
    var c = cauHinh_();
    if (p.action === "layToChuc") {
      if (!p.org || !dungMa_(c["MA_" + p.org], p.ma)) return traVe_({ ok: false, loi: "Mã nhập liệu không đúng." });
      var ky = { loai: p.loai, so: p.so, nam: p.nam }, r = timDong_(kyKey_(ky), p.org);
      return traVe_({ ok: true, ban: r ? r.ban : null });
    }
    if (p.action === "kiemMa") {
      return traVe_({ ok: !!p.org && dungMa_(c["MA_" + p.org], p.ma) });
    }
    if (p.action === "trangThai") {
      var key = kyKey_({ loai: p.loai, so: p.so, nam: p.nam }), ds = {};
      docTatCa_().forEach(function (r) { if (r.kyKey === key) ds[r.org] = r.capNhat; });
      return traVe_({ ok: true, daGui: ds });
    }
    if (p.action === "layNam") {
      if (!dungMa_(c.MA_QUAN_TRI, p.ma)) return traVe_({ ok: false, loi: "Mã quản trị không đúng." });
      var nam = Number(p.nam), ra = [];
      docTatCa_().forEach(function (r) { if (Number(r.nam) === nam || Number(r.nam) === nam - 1) ra.push(r.ban); });
      return traVe_({ ok: true, ds: ra, cauHinh: { tenXa: c.TEN_XA, soAp: c.SO_AP, nguoiKy: c.NGUOI_KY, noiNhan: c.NOI_NHAN } });
    }
    return traVe_({ ok: false, loi: "Yêu cầu không hợp lệ." });
  } catch (err) { return traVe_({ ok: false, loi: String(err.message || err) }); }
}
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var b = JSON.parse(e.postData.contents);
    if (b.action !== "gui") return traVe_({ ok: false, loi: "Yêu cầu không hợp lệ." });
    var c = cauHinh_();
    if (!TEN_TO_CHUC[b.org] || !dungMa_(c["MA_" + b.org], b.ma)) return traVe_({ ok: false, loi: "Mã nhập liệu không đúng." });
    if (!b.ky || ["thang", "quy", "6thang", "9thang", "nam"].indexOf(b.ky.loai) < 0) return traVe_({ ok: false, loi: "Kỳ báo cáo không hợp lệ." });
    var sach = locSoLieu_(b.org, b.values || {});
    var ban = { app: "ROBOT_BAO_CAO_MTTQ", ver: 1, org: b.org, ky: { loai: b.ky.loai, so: Number(b.ky.so) || 0, nam: Number(b.ky.nam) }, nguoiNhap: String(b.nguoiNhap || "").slice(0, 80), capNhat: new Date().toISOString(), values: sach };
    var s = JSON.stringify(ban);
    if (s.length > 45000) return traVe_({ ok: false, loi: "Số liệu quá dài, hãy rút gọn các ô ghi chữ." });
    lock.waitLock(20000);
    var sh = trang_("SO_LIEU"), key = kyKey_(ban.ky), r = timDong_(key, b.org);
    var dong = [key, ban.ky.loai, ban.ky.so, ban.ky.nam, b.org, ban.nguoiNhap, Utilities.formatDate(new Date(), TZ, "dd/MM/yyyy HH:mm:ss"), s];
    if (r) sh.getRange(r.hang, 1, 1, dong.length).setValues([dong]); else sh.appendRow(dong);
    nhatKy_("Nhận số liệu", TEN_TO_CHUC[b.org] + " - " + key + " - " + ban.nguoiNhap);
    return traVe_({ ok: true, capNhat: ban.capNhat });
  } catch (err) { return traVe_({ ok: false, loi: String(err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (x) { } }
}
function locSoLieu_(org, v) {
  var out = {};
  Object.keys(v).forEach(function (k) {
    var f = FIELD_INDEX[k]; if (!f || f.org !== org) return;
    var x = v[k];
    if (f.type === "n" || f.type === "p") { var n = ENGINE.toNum(x); if (n !== null) out[k] = n; else if (typeof x === "string" && x.trim()) out[k] = x.slice(0, 30); }
    else if (f.type === "m") { if (Array.isArray(x)) out[k] = x.filter(function (o) { return f.opts.indexOf(o) >= 0; }); }
    else if (f.type === "list") { if (Array.isArray(x)) out[k] = x.slice(0, 40).map(function (r) { return { ten: String(r.ten || "").slice(0, 300), keHoach: String(r.keHoach || "").slice(0, 100), ketQua: String(r.ketQua || "").slice(0, 100), danhGia: String(r.danhGia || "").slice(0, 20) }; }); }
    else if (typeof x === "string") out[k] = x.slice(0, 3000);
  });
  return out;
}
function docTatCa_() {
  var v = trang_("SO_LIEU").getDataRange().getValues(), ra = [];
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0]) continue;
    var ban = null; try { ban = JSON.parse(v[i][7]); } catch (e) { continue; }
    ra.push({ hang: i + 1, kyKey: String(v[i][0]), loai: v[i][1], so: v[i][2], nam: v[i][3], org: String(v[i][4]), capNhat: v[i][6], ban: ban });
  }
  return ra;
}
function timDong_(key, org) {
  var ds = docTatCa_();
  for (var i = 0; i < ds.length; i++) if (ds[i].kyKey === key && ds[i].org === org) return ds[i];
  return null;
}

/* ---------- Robot tự làm báo cáo ---------- */
function homNay_() {
  var d = new Date();
  return { ngay: Number(Utilities.formatDate(d, TZ, "d")), thang: Number(Utilities.formatDate(d, TZ, "M")), nam: Number(Utilities.formatDate(d, TZ, "yyyy")) };
}
function soLieuKy_(ky, tatCa) {
  /* lấy số liệu từng tổ chức của kỳ; kỳ lớn không có số liệu riêng thì cộng dồn các tháng */
  var info = ENGINE.kyInfo(ky), key = kyKey_(ky), theoTC = {}, nguon = {};
  Object.keys(TEN_TO_CHUC).forEach(function (org) {
    var truc = null;
    tatCa.forEach(function (r) { if (r.kyKey === key && r.org === org) truc = r.ban; });
    if (truc && Object.keys(truc.values || {}).length) { theoTC[org] = truc.values; nguon[org] = "số liệu " + info.ten; return; }
    if (ky.loai === "thang") return;
    var thang = [];
    info.thangCo.forEach(function (m) {
      tatCa.forEach(function (r) { if (r.kyKey === kyKey_({ loai: "thang", so: m, nam: ky.nam }) && r.org === org) thang.push({ thang: m, values: r.ban.values }); });
    });
    if (thang.length) { theoTC[org] = ENGINE.congDon(thang); nguon[org] = "cộng dồn " + thang.length + "/" + info.thangCo.length + " tháng"; }
  });
  return { theoTC: theoTC, nguon: nguon };
}
function lamBaoCao_(ky, ngayChot) {
  var c = cauHinh_(), tatCa = docTatCa_(), sl = soLieuKy_(ky, tatCa), info = ENGINE.kyInfo(ky);
  var data = {}; Object.keys(sl.theoTC).forEach(function (o) { Object.keys(sl.theoTC[o]).forEach(function (k) { data[k] = sl.theoTC[o][k]; }); });
  var thieu = Object.keys(TEN_TO_CHUC).filter(function (o) { return !sl.theoTC[o]; }).map(function (o) { return TEN_TO_CHUC[o]; });
  if (!Object.keys(data).length) return { ok: false, ten: info.ten, thieu: thieu };
  var cfg = { tenXa: c.TEN_XA || "Trường Khánh", soAp: Number(c.SO_AP) || 9, soToChuc: 5 };
  var r = ENGINE.viet(data, cfg, ky, { seed: (Date.now() % 1000000000) + 1, doDai: "day", denNgay: ngayChot.denNgay });
  var i1 = ENGINE.kiemTra(r.blocks, data, r.ctx), sua = ENGINE.tuSua(r.blocks), i2 = ENGINE.kiemTra(r.blocks, data, r.ctx), lt = ENGINE.quyTac(data, cfg);
  var meta = { tenXa: cfg.tenXa, soVB: "", diaDanhNgay: cfg.tenXa + ", ngày " + ngayChot.ngayKy, nguoiKy: c.NGUOI_KY || "", kyThay: false, noiNhan: String(c.NOI_NHAN || "").split(/\n+/).filter(String) };
  var u8 = DOCX.build(r.blocks, meta), bytes = new Array(u8.length);
  for (var i = 0; i < u8.length; i++) bytes[i] = u8[i] > 127 ? u8[i] - 256 : u8[i];
  var ten = "Báo cáo MTTQ " + info.ten + " (robot viết " + Utilities.formatDate(new Date(), TZ, "dd-MM-yyyy") + ").docx";
  var blob = Utilities.newBlob(bytes, MIME_DOCX, ten);
  var file = DriveApp.getFolderById(thuocTinh_().getProperty("FOLDER_ID")).createFile(blob);
  return { ok: true, ten: info.ten, file: file, blob: blob, i1: i1.length, sua: sua, i2: i2.concat(lt), thieu: thieu, nguon: sl.nguon };
}
function guiThu_(kq, ngayChot) {
  var c = cauHinh_(), to = String(c.EMAIL_NHAN || Session.getEffectiveUser().getEmail());
  var ok = kq.filter(function (x) { return x.ok; });
  var html = "<div style='font-family:Arial,sans-serif;font-size:14px'><p>Robot báo cáo MTTQ xã " + (c.TEN_XA || "") + " đã tự viết báo cáo ngày " + ngayChot.ngayKy + " (số liệu tính đến ngày " + ngayChot.denNgay + ").</p>";
  kq.forEach(function (x) {
    html += "<h3 style='color:#8c1d17;margin:14px 0 4px'>Báo cáo " + x.ten + "</h3>";
    if (!x.ok) { html += "<p>Chưa có số liệu của tổ chức nào nên chưa viết được.</p>"; return; }
    html += "<p>File Word đính kèm thư này và đã lưu trong Google Drive: <a href='" + x.file.getUrl() + "'>" + x.file.getName() + "</a></p>";
    html += "<p>Tự kiểm tra: vòng 1 phát hiện " + x.i1 + " điểm, robot tự sửa " + x.sua + " đoạn; vòng 2 còn " + x.i2.length + " điểm cần anh xem.</p>";
    if (x.thieu.length) html += "<p style='color:#b26a00'><b>Chưa có số liệu:</b> " + x.thieu.join(", ") + ".</p>";
    var ng = Object.keys(x.nguon).map(function (o) { return TEN_TO_CHUC[o] + ": " + x.nguon[o]; });
    if (ng.length) html += "<p style='color:#555'>Nguồn số liệu: " + ng.join("; ") + ".</p>";
    if (x.i2.length) html += "<ul>" + x.i2.slice(0, 25).map(function (i) { return "<li>" + (i.muc === "loi" ? "Lỗi" : i.muc === "canh_bao" ? "Cảnh báo" : "Gợi ý") + ": " + String(i.msg).replace(/</g, "&lt;") + "</li>"; }).join("") + "</ul>";
  });
  html += "<p style='color:#555'>Anh mở file Word, ghi số văn bản, rà soát lại rồi trình ký. Muốn viết lại với cách diễn đạt khác, mở trang tổng hợp và bấm \"Viết lại bản khác\".</p></div>";
  MailApp.sendEmail({ to: to, subject: "[Robot báo cáo] " + kq.map(function (x) { return "Báo cáo " + x.ten; }).join(" và ") + (ok.length ? "" : " - chưa có số liệu"), htmlBody: html, attachments: ok.map(function (x) { return x.blob; }), name: "Robot báo cáo MTTQ" });
}
function baoCaoNgay9() {
  var h = homNay_(), dd = function (x) { return (x < 10 ? "0" : "") + x; };
  var ngayChot = { denNgay: "08/" + dd(h.thang) + "/" + h.nam, ngayKy: dd(h.ngay) + " tháng " + dd(h.thang) + " năm " + h.nam };
  var dsKy = [{ loai: "thang", so: h.thang, nam: h.nam }];
  if (h.thang === 3) dsKy.push({ loai: "quy", so: 1, nam: h.nam });
  if (h.thang === 6) dsKy.push({ loai: "6thang", so: 0, nam: h.nam });
  if (h.thang === 9) dsKy.push({ loai: "9thang", so: 0, nam: h.nam });
  if (h.thang === 12) dsKy.push({ loai: "nam", so: 0, nam: h.nam });
  var kq = dsKy.map(function (k) { try { return lamBaoCao_(k, ngayChot); } catch (e) { nhatKy_("Lỗi viết báo cáo", ENGINE.kyInfo(k).ten + ": " + e.message); return { ok: false, ten: ENGINE.kyInfo(k).ten, thieu: [], loi: e.message }; } });
  guiThu_(kq, ngayChot);
  nhatKy_("Robot viết báo cáo", kq.map(function (x) { return x.ten + (x.ok ? ": đã viết" : ": chưa có số liệu"); }).join("; "));
}
function nhacNgay7() {
  var h = homNay_(), key = kyKey_({ loai: "thang", so: h.thang, nam: h.nam }), co = {};
  docTatCa_().forEach(function (r) { if (r.kyKey === key) co[r.org] = true; });
  var thieu = Object.keys(TEN_TO_CHUC).filter(function (o) { return !co[o]; });
  var c = cauHinh_(), to = String(c.EMAIL_NHAN || Session.getEffectiveUser().getEmail());
  var noi = thieu.length ? "Đến sáng nay còn " + thieu.length + "/5 tổ chức chưa gửi số liệu tháng " + h.thang + "/" + h.nam + ": " + thieu.map(function (o) { return TEN_TO_CHUC[o]; }).join(", ") + ". Robot sẽ tự viết báo cáo vào sáng ngày 09; anh nhắc các đồng chí gửi số liệu trước ngày 09."
    : "Cả 5 tổ chức đã gửi số liệu tháng " + h.thang + "/" + h.nam + ". Robot sẽ tự viết báo cáo vào sáng ngày 09.";
  MailApp.sendEmail({ to: to, subject: "[Robot báo cáo] Nhắc số liệu tháng " + h.thang + "/" + h.nam, body: noi, name: "Robot báo cáo MTTQ" });
  nhatKy_("Nhắc số liệu", noi);
}
/* Chạy thử bằng tay: viết ngay báo cáo tháng hiện tại và gửi thư */
function chayThuNgay() {
  var h = homNay_(), dd = function (x) { return (x < 10 ? "0" : "") + x; };
  var ngayChot = { denNgay: dd(h.ngay) + "/" + dd(h.thang) + "/" + h.nam, ngayKy: dd(h.ngay) + " tháng " + dd(h.thang) + " năm " + h.nam };
  var kq = [lamBaoCao_({ loai: "thang", so: h.thang, nam: h.nam }, ngayChot)];
  guiThu_(kq, ngayChot);
  return kq[0].ok ? kq[0].file.getUrl() : "Chưa có số liệu";
}
