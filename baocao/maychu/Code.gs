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
   DANH MỤC NỘI DUNG BÁO CÁO - ROBOT BÁO CÁO MTTQ (BẢN VIẾT TỰ DO)
   Mỗi tổ chức có: (A) nhiệm vụ riêng của tổ chức;
   (B/C) nhiệm vụ MTTQ giao cho cán bộ của tổ chức đó.
   Mỗi mục là một câu hỏi: đoạn nêu yêu cầu (hoi), gợi ý cách viết (goiY)
   và một khung để đơn vị tự viết đoạn trả lời.
   dong: trả lời mỗi dòng một ý (nhiệm vụ, kiến nghị, chỉ tiêu).
   kieu "cuoi": khi cộng dồn các tháng chỉ lấy tháng gần nhất.
   L: chỉ dùng cho báo cáo 6 tháng, 9 tháng, năm.
   ========================================================== */
function Q(k, t, hoi, goiY, x) {
  var f = { k: k, t: t, hoi: hoi, goiY: goiY, type: "tt", u: "" };
  if (x) for (var p in x) f[p] = x[p];
  return f;
}

var SCHEMA = [
  /* ------------------------------------------------------ */
  {
    id: "MT", ten: "Ủy ban MTTQ xã (Thường trực, Cơ quan)", ngan: "MTTQ xã",
    mau: "#b3261e", nguoi: "Ban Thường trực, chuyên viên tổng hợp, kế toán của Cơ quan MTTQ xã",
    sections: [
      { id: "MT1", ten: "Thông tin chung của kỳ báo cáo", fields: [
        Q("mt_canCu", "Văn bản căn cứ của báo cáo",
          "Ghi văn bản làm căn cứ báo cáo (nghị quyết, chương trình công tác năm của Ủy ban MTTQ xã, văn bản chỉ đạo của cấp trên). Bỏ trống thì robot ghi căn cứ chương trình công tác năm.",
          "Thực hiện Nghị quyết số …/NQ-MTTQ-UB ngày …/…/… của Hội nghị Ủy ban MTTQ Việt Nam xã … về chương trình phối hợp và thống nhất hành động năm …", { kieu: "cuoi" }),
        Q("mt_tinhHinh", "Tình hình chung của kỳ báo cáo",
          "Khái quát các sự kiện chính trị, nhiệm vụ lớn diễn ra trong kỳ; những thuận lợi, khó khăn chủ yếu; tình hình tư tưởng Nhân dân và những vấn đề Nhân dân quan tâm, kiến nghị nhiều.",
          "Trong kỳ, địa phương tập trung thực hiện … Bên cạnh thuận lợi, còn gặp khó khăn như … Tình hình tư tưởng Nhân dân …; Nhân dân quan tâm, kiến nghị nhiều về …")
      ]},
      { id: "MT2", ten: "Công tác chỉ đạo, hướng dẫn, triển khai", fields: [
        Q("mt_chiDao", "Công tác chỉ đạo, hướng dẫn, triển khai",
          "Nêu rõ số văn bản Ban Thường trực đã ban hành (kế hoạch, báo cáo, công văn, tờ trình); số cuộc họp Ban Thường trực, hội nghị Ủy ban, giao ban với Ban Công tác Mặt trận ấp, hội nghị liên tịch; số hội nghị cấp trên đã tham dự và lượt cán bộ dự; việc chỉ đạo nổi bật trong kỳ.",
          "Ban hành … kế hoạch, … báo cáo, … công văn, thông báo, hướng dẫn và … tờ trình, đề án, phương án. Tổ chức … cuộc họp Ban Thường trực, … hội nghị Ủy ban MTTQ xã, … cuộc giao ban với Ban Công tác Mặt trận ấp, … hội nghị liên tịch khối Mặt trận - đoàn thể. Tham dự … hội nghị cấp trên với … lượt cán bộ. Việc chỉ đạo, văn bản nổi bật: ….")
      ]},
      { id: "MT3", ten: "Tổ chức, hiệp thương, cán bộ, kiểm tra, thi đua - khen thưởng", fields: [
        Q("mt_toChuc", "Công tác tổ chức, cán bộ, kiểm tra, thi đua - khen thưởng",
          "Nêu rõ việc kiện toàn Ban Công tác Mặt trận ấp, hội nghị hiệp thương; số Trưởng Ban Công tác Mặt trận được bồi dưỡng, lượt cán bộ được cử tập huấn; số cuộc kiểm tra; số tập thể, cá nhân được MTTQ, UBND xã khen thưởng; việc nổi bật về tổ chức, cán bộ.",
          "Kiện toàn Ban Công tác Mặt trận … ấp; tổ chức … hội nghị hiệp thương; bồi dưỡng … Trưởng Ban Công tác Mặt trận; cử … lượt cán bộ đi tập huấn, bồi dưỡng; kiểm tra … cuộc; khen thưởng … tập thể, … cá nhân. Có … Ban Công tác Mặt trận ấp xếp loại hoàn thành tốt nhiệm vụ trở lên. Việc nổi bật về tổ chức, cán bộ: ….")
      ]},
      { id: "MT4", ten: "Quỹ \"Vì người nghèo\", Quỹ cứu trợ (kế toán viết)", fields: [
        Q("mt_quy", "Quỹ \"Vì người nghèo\", Quỹ cứu trợ (kế toán viết)",
          "Nêu rõ số dư Quỹ \"Vì người nghèo\" đầu kỳ, số vận động và số chi trong kỳ, nội dung chi chủ yếu; số vận động, số chi Quỹ cứu trợ.",
          "Quỹ \"Vì người nghèo\": số dư đầu kỳ … triệu đồng; vận động trong kỳ … triệu đồng (chỉ tiêu cả năm … triệu đồng); chi … triệu đồng. Quỹ cứu trợ: vận động … triệu đồng, chi … triệu đồng. Nội dung chi chủ yếu: ….")
      ]},
      { id: "MT5", ten: "Chuyển đổi số, thông tin trên không gian mạng", fields: [
        Q("mt_cds", "Công tác chuyển đổi số, thông tin trên không gian mạng",
          "Nêu rõ số tin, bài, video đã đăng và lượt xem, tương tác; số tổ chức có fanpage hoạt động, số nhóm Zalo ấp được duy trì; số hồ sơ được số hóa, tỷ lệ văn bản điện tử, ký số; lượt tương tác trên \"Mặt trận số\"; việc nổi bật về chuyển đổi số.",
          "Đăng tải … tin, bài, video, infographic với … lượt xem, tương tác; … tổ chức có fanpage hoạt động; duy trì … nhóm Zalo ấp; số hóa … hồ sơ, tài liệu; tỷ lệ văn bản điện tử, ký số đạt …%; ghi nhận … lượt tương tác, phản ánh trên \"Mặt trận số\". Việc nổi bật về chuyển đổi số: ….")
      ]},
      { id: "MT6", ten: "Kết quả thực hiện chỉ tiêu nghị quyết", L: true, fields: [
        Q("mt_chiTieu", "Kết quả thực hiện các chỉ tiêu nghị quyết",
          "Ghi kết quả thực hiện từng chỉ tiêu nghị quyết năm, mỗi dòng một chỉ tiêu: tên chỉ tiêu, kế hoạch, kết quả đạt được và tự đánh giá (vượt, đạt, chưa đạt).",
          "Mỗi dòng một chỉ tiêu, ví dụ:\n- Vận động Quỹ \"Vì người nghèo\": kế hoạch … triệu đồng, kết quả … triệu đồng, đạt …%;\n- Xây mới, sửa chữa nhà Đại đoàn kết: kế hoạch … căn, kết quả … căn, vượt chỉ tiêu;", { dong: true, kieu: "cuoi" })
      ]},
      { id: "MT7", ten: "Đánh giá chung, kiến nghị, nhiệm vụ kỳ tới", fields: [
        Q("mt_uuDiem", "Ưu điểm, kết quả nổi bật",
          "Nêu những ưu điểm, kết quả nổi bật của công tác Mặt trận và các tổ chức chính trị - xã hội trong kỳ. Bỏ trống thì robot tự khái quát từ các nội dung đã viết.",
          "Công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội trong kỳ có nhiều chuyển biến tích cực; nổi bật là …"),
        Q("mt_hanChe", "Hạn chế",
          "Nêu những hạn chế, tồn tại trong kỳ báo cáo, mỗi dòng một ý.",
          "Mỗi dòng một ý, ví dụ:\n- Một số Ban Công tác Mặt trận ấp hoạt động chưa đều;\n- Công tác …", { dong: true }),
        Q("mt_nguyenNhan", "Nguyên nhân của hạn chế",
          "Nêu nguyên nhân của những hạn chế (khách quan, chủ quan).",
          "Nguyên nhân khách quan: … Nguyên nhân chủ quan: …"),
        Q("mt_baiHoc", "Bài học kinh nghiệm",
          "Nêu các bài học kinh nghiệm rút ra qua thực tiễn công tác, mỗi dòng một bài học.",
          "Mỗi dòng một bài học, ví dụ:\n- Bám sát sự lãnh đạo của cấp ủy, …;\n- …", { dong: true, L: true }),
        Q("mt_kienNghi", "Kiến nghị, đề xuất",
          "Ghi kiến nghị, đề xuất với Đảng ủy, UBND xã và với Ủy ban MTTQ cấp trên, mỗi dòng một kiến nghị.",
          "Mỗi dòng một kiến nghị, ví dụ:\n- Đối với Đảng ủy, UBND xã: …;\n- Đối với Ủy ban MTTQ cấp trên: …", { dong: true }),
        Q("mt_nhiemVu", "Nhiệm vụ trọng tâm kỳ tới của Ủy ban MTTQ xã",
          "Nêu các nhiệm vụ trọng tâm của Ủy ban MTTQ xã trong kỳ tới, mỗi dòng một việc. Bỏ trống thì robot tự đề xuất nhiệm vụ theo chức năng.",
          "Mỗi dòng một việc, ví dụ:\n- Tiếp tục …;\n- Tổ chức …;\n- Phối hợp …", { dong: true, kieu: "cuoi" })
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "ND", ten: "Hội Nông dân", ngan: "Hội Nông dân", mau: "#2e7d32",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội Nông dân và công chức giúp việc Hội",
    sections: [
      { id: "ND1", ten: "A. Nhiệm vụ của Hội Nông dân", fields: [
        Q("nd_tuyenTruyen", "Công tác tuyên truyền, sinh hoạt, tập huấn",
          "Nêu rõ tổng số cuộc tuyên truyền, sinh hoạt, tập huấn do Hội chủ trì hoặc phối hợp tổ chức; có bao nhiêu lượt cán bộ, hội viên, Nhân dân tham dự; nội dung tuyên truyền, tập huấn chủ yếu.",
          "Tổ chức … cuộc tuyên truyền, sinh hoạt, tập huấn (trong đó Hội chủ trì … cuộc; tập huấn, chuyển giao khoa học kỹ thuật … cuộc), với … lượt cán bộ, hội viên, Nhân dân tham dự. Nội dung tuyên truyền, tập huấn chủ yếu: …."),
        Q("nd_toChuc", "Công tác xây dựng tổ chức Hội, phát triển hội viên",
          "Nêu rõ số hội viên đầu kỳ, số kết nạp mới so với chỉ tiêu, số xóa tên qua rà soát, tổng số hội viên hiện nay và số chi hội; tỷ lệ thu hội phí, tỷ lệ sinh hoạt; số cuộc kiểm tra, giám sát của Hội; số hội viên ưu tú giới thiệu cho Đảng; khen thưởng của ngành dọc cấp trên.",
          "Đầu kỳ có … hội viên; kết nạp mới … hội viên (chỉ tiêu … hội viên); xóa tên qua rà soát … hội viên; hiện có … hội viên trong … chi hội. Có … chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên; đối tượng tập hợp theo điều lệ … người. Thu hội phí đạt …%; tỷ lệ hội viên sinh hoạt …%. Kiểm tra, giám sát … cuộc, trong đó giám sát do Hội chủ trì … cuộc. Giới thiệu … hội viên ưu tú cho Đảng. Được khen thưởng … tập thể, … cá nhân."),
        Q("nd_sxkd", "Phong trào sản xuất, kinh doanh giỏi; kinh tế tập thể",
          "Nêu rõ số hộ sản xuất, kinh doanh giỏi các cấp; số hợp tác xã, tổ hợp tác, câu lạc bộ, chi tổ hội nghề nghiệp thành lập mới; số mô hình sản xuất hiệu quả và diện tích; sản lượng nông sản được kết nối tiêu thụ; giá trị giống, vật tư được cung ứng.",
          "Có … hộ đạt sản xuất, kinh doanh giỏi cấp xã, … hộ cấp thành phố, … hộ cấp Trung ương. Thành lập mới … hợp tác xã, … tổ hợp tác (… thành viên), … câu lạc bộ, chi, tổ hội nghề nghiệp. Duy trì, nhân rộng … mô hình sản xuất hiệu quả trên … ha; kết nối tiêu thụ … tấn nông sản; cung ứng giống, vật tư, chế phẩm trị giá … triệu đồng."),
        Q("nd_von", "Công tác hỗ trợ vốn, bảo hiểm cho hội viên",
          "Nêu rõ số tiền giải ngân và số hộ vay Quỹ Hỗ trợ nông dân, dư nợ hiện nay; dư nợ, số hộ vay và tỷ lệ nợ quá hạn vốn ủy thác Ngân hàng Chính sách xã hội; kết quả vận động bảo hiểm xã hội tự nguyện, tỷ lệ hội viên có bảo hiểm y tế.",
          "Quỹ Hỗ trợ nông dân giải ngân … triệu đồng cho … hộ; dư nợ hiện nay … triệu đồng với … hộ. Vốn ủy thác Ngân hàng Chính sách xã hội dư nợ … tỷ đồng, … hộ vay, nợ quá hạn …%. Vận động … người tham gia bảo hiểm xã hội tự nguyện (chỉ tiêu … người); …% hội viên có bảo hiểm y tế."),
        Q("nd_anSinh", "Công tác an sinh, xây dựng nông thôn mới, môi trường, chuyển đổi số",
          "Nêu rõ số phần quà, giá trị, số gạo hỗ trợ hội viên khó khăn; số công trình giao thông nông thôn phối hợp xây dựng và giá trị; diện tích đất, số tiền hội viên hiến tặng, đóng góp; khối lượng bao bì thuốc bảo vệ thực vật thu gom; số lượt hội viên được hướng dẫn kỹ năng số; hoạt động nổi bật khác.",
          "Hỗ trợ … phần quà trị giá … triệu đồng và … kg gạo cho hội viên, nông dân khó khăn. Phối hợp xây dựng … công trình giao thông nông thôn trị giá … triệu đồng; hội viên hiến … m² đất, đóng góp … triệu đồng tu sửa đường, công trình. Thu gom … kg bao bì thuốc bảo vệ thực vật. Hướng dẫn kỹ năng số, cài đặt ứng dụng cho … lượt hội viên. Hoạt động nổi bật khác của Hội: …."),
        Q("nd_nhiemVu", "Nhiệm vụ trọng tâm kỳ tới của Hội",
          "Nêu các nhiệm vụ trọng tâm của Hội trong kỳ tới, mỗi dòng một việc. Bỏ trống thì robot tự đề xuất nhiệm vụ theo chức năng của Hội.",
          "Mỗi dòng một việc, ví dụ:\n- Tiếp tục …;\n- Tổ chức …;\n- Phối hợp …", { dong: true, kieu: "cuoi" })
      ]},
      { id: "ND2", mttq: true, ten: "B. Nhiệm vụ MTTQ giao cho cán bộ Hội Nông dân: dân chủ, giám sát, phản biện xã hội, tiếp xúc cử tri, dân vận", fields: [
        Q("gs_giamSat", "Công tác giám sát, phản biện xã hội, góp ý xây dựng Đảng, chính quyền",
          "Nêu rõ tổng số cuộc giám sát do Mặt trận chủ trì, phối hợp (không tính các cuộc do các Hội chủ trì); nội dung giám sát; số kiến nghị sau giám sát và số đã được giải quyết; số hội nghị phản biện xã hội, số văn bản dự thảo được góp ý; lượt góp ý xây dựng Đảng, chính quyền; số phiếu khảo sát sự hài lòng của Nhân dân.",
          "Mặt trận chủ trì, phối hợp … cuộc giám sát (trong đó chủ trì … cuộc); qua giám sát kiến nghị … nội dung, đã được giải quyết … nội dung. Tổ chức … hội nghị phản biện xã hội, góp ý … văn bản dự thảo; … lượt góp ý xây dựng Đảng, chính quyền, đảng viên; lấy … phiếu khảo sát sự hài lòng của Nhân dân. Nội dung giám sát: …. Việc nổi bật khác: …."),
        Q("tx_cuTri", "Công tác tiếp xúc cử tri, đối thoại với Nhân dân",
          "Nêu rõ số hội nghị tiếp xúc cử tri và lượt cử tri tham dự; số ý kiến, kiến nghị được tổng hợp, số nội dung được giải trình tại hội nghị, số chuyển cấp có thẩm quyền, số đã có văn bản trả lời; lĩnh vực cử tri kiến nghị nhiều; số hội nghị đối thoại, diễn đàn và kết quả \"Tháng nghe dân nói\".",
          "Phối hợp tổ chức … hội nghị tiếp xúc cử tri với … lượt cử tri tham dự; tổng hợp … ý kiến, kiến nghị; giải trình ngay tại hội nghị … nội dung, chuyển cấp có thẩm quyền … nội dung; đến nay đã có văn bản trả lời, giải quyết … kiến nghị. Tổ chức … hội nghị đối thoại, diễn đàn lắng nghe ý kiến Nhân dân với … lượt người tham dự; … ấp tổ chức \"Tháng nghe dân nói\" với … lượt người tham dự. Lĩnh vực cử tri kiến nghị nhiều: …."),
        Q("dv_danVan", "Công tác dân vận, nắm tình hình Nhân dân",
          "Nêu rõ số mô hình \"Dân vận khéo\" được duy trì, xây dựng mới và tên một số mô hình tiêu biểu; số báo cáo tình hình Nhân dân, dư luận xã hội đã thực hiện.",
          "Duy trì … mô hình \"Dân vận khéo\", xây dựng mới … mô hình; thực hiện … báo cáo tình hình Nhân dân, dư luận xã hội. Tên mô hình \"Dân vận khéo\" tiêu biểu: ….")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "PN", ten: "Hội Liên hiệp Phụ nữ (kèm Hội Người cao tuổi)", ngan: "Hội Liên hiệp Phụ nữ", mau: "#ad1457",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội LHPN và công chức giúp việc Hội",
    sections: [
      { id: "PN1", ten: "A. Nhiệm vụ của Hội Liên hiệp Phụ nữ", fields: [
        Q("pn_tuyenTruyen", "Công tác tuyên truyền, hoạt động văn hóa",
          "Nêu rõ tổng số cuộc tuyên truyền do Hội chủ trì hoặc phối hợp tổ chức; có bao nhiêu lượt hội viên, phụ nữ, Nhân dân tham dự; nội dung tuyên truyền chủ yếu; số hội thi, hoạt động văn hóa, văn nghệ, thể thao và tên hoạt động tiêu biểu.",
          "Tổ chức … cuộc tuyên truyền (trong đó Hội chủ trì … cuộc), với … lượt hội viên, phụ nữ, Nhân dân tham dự; tổ chức … hội thi, hoạt động văn hóa, văn nghệ, thể thao. Nội dung tuyên truyền chủ yếu: …. Tên hội thi, hoạt động tiêu biểu: …."),
        Q("pn_toChuc", "Công tác xây dựng tổ chức Hội, phát triển hội viên",
          "Nêu rõ số hội viên đầu kỳ, số kết nạp mới so với chỉ tiêu, số xóa tên, tổng số hội viên hiện nay và số chi hội; số cuộc giám sát do Hội chủ trì; số hội viên ưu tú giới thiệu cho Đảng; khen thưởng của ngành dọc cấp trên.",
          "Đầu kỳ có … hội viên; kết nạp mới … hội viên (chỉ tiêu … hội viên); xóa tên qua rà soát … hội viên; hiện có … hội viên trong … chi hội. Có … chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên; đối tượng tập hợp theo điều lệ … người. Giám sát do Hội chủ trì … cuộc. Giới thiệu … hội viên ưu tú cho Đảng. Được khen thưởng … tập thể, … cá nhân."),
        Q("pn_chamLo", "Công tác chăm lo, hỗ trợ phụ nữ và trẻ em",
          "Nêu rõ số phần quà, giá trị quà tặng gia đình chính sách, hộ nghèo, hội viên khó khăn do Hội vận động; số ấp duy trì \"Gian hàng 0 đồng\" và số quần áo, quà đã trao; số trẻ em có hoàn cảnh khó khăn được nhận đỡ đầu.",
          "Thăm, tặng … phần quà trị giá … triệu đồng; … ấp duy trì \"Gian hàng 0 đồng\" với … bộ quần áo, … phần quà; nhận đỡ đầu … trẻ em có hoàn cảnh khó khăn (\"Mẹ đỡ đầu\")."),
        Q("pn_kinhTe", "Công tác hỗ trợ phụ nữ phát triển kinh tế",
          "Nêu rõ số tổ, nhóm, câu lạc bộ thành lập mới và đang duy trì, số thành viên; số hộ kinh doanh nữ được hỗ trợ; số tổ vay vốn ủy thác, dư nợ, số thành viên, tỷ lệ nợ quá hạn; kết quả phối hợp với Quỹ tín dụng nhân dân.",
          "Thành lập mới … tổ, nhóm, câu lạc bộ với … thành viên; duy trì … tổ với … thành viên; hỗ trợ … hộ kinh doanh nữ. Quản lý … tổ vay vốn ủy thác, dư nợ … tỷ đồng, … thành viên, nợ quá hạn …%. Phối hợp Quỹ tín dụng nhân dân duy trì … tổ với … thành viên, số tiền vay … triệu đồng."),
        Q("pn_giaDinh", "Xây dựng gia đình, bảo vệ môi trường, chuyển đổi số",
          "Nêu rõ số hộ mới đạt tiêu chí \"Gia đình 5 không, 3 sạch, 3 an\"; chiều dài công trình \"Đường hoa, nhà sạch\"; số lượt hội viên được hướng dẫn kỹ năng số; hoạt động nổi bật khác của Hội.",
          "Thêm … hộ đạt tiêu chí \"Gia đình 5 không, 3 sạch, 3 an\"; thực hiện công trình \"Đường hoa, nhà sạch\" dài … m; hướng dẫn kỹ năng số cho … lượt hội viên. Hoạt động nổi bật khác của Hội: …."),
        Q("pn_nhiemVu", "Nhiệm vụ trọng tâm kỳ tới của Hội",
          "Nêu các nhiệm vụ trọng tâm của Hội trong kỳ tới, mỗi dòng một việc. Bỏ trống thì robot tự đề xuất nhiệm vụ theo chức năng của Hội.",
          "Mỗi dòng một việc, ví dụ:\n- Tiếp tục …;\n- Tổ chức …;\n- Phối hợp …", { dong: true, kieu: "cuoi" })
      ]},
      { id: "PN2", ten: "B. Hội Người cao tuổi (do cán bộ Hội Phụ nữ phụ trách)", fields: [
        Q("nct_hoatDong", "Hoạt động của Hội Người cao tuổi",
          "Nêu rõ tổng số hội viên, số chi hội, số kết nạp mới; số cuộc sinh hoạt, tuyên truyền và lượt người tham dự; số người cao tuổi được chúc thọ, mừng thọ; quà tặng; số câu lạc bộ và thành viên; lượt được khám, tư vấn sức khỏe; hoạt động nổi bật.",
          "Hội Người cao tuổi hiện có … hội viên trong … chi hội, kết nạp mới … hội viên; tổ chức … cuộc sinh hoạt, tuyên truyền với … lượt người tham dự; chúc thọ, mừng thọ … người; tặng … phần quà trị giá … triệu đồng; duy trì … câu lạc bộ với … thành viên; … lượt người cao tuổi được khám, tư vấn sức khỏe. Hoạt động nổi bật: ….")
      ]},
      { id: "PN3", mttq: true, ten: "C. Nhiệm vụ MTTQ giao cho cán bộ Hội Phụ nữ: dân tộc, tôn giáo, dân chủ cơ sở, Ban Thanh tra nhân dân, tiếp công dân, đơn thư, hòa giải", fields: [
        Q("dc_danToc", "Công tác dân tộc, tôn giáo, thực hiện dân chủ ở cơ sở",
          "Nêu rõ lượt thăm hỏi, gặp gỡ người có uy tín, chức sắc, chức việc tôn giáo, cơ sở thờ tự; số ấp rà soát, thực hiện hương ước, quy ước; số hội nghị Nhân dân, hội nghị thực hiện dân chủ; số ý kiến qua hòm thư góp ý; số ấp tổ chức bầu Trưởng ấp; hoạt động nổi bật trong đồng bào dân tộc, tôn giáo.",
          "Thăm hỏi, gặp gỡ … lượt người có uy tín, chức sắc, chức việc tôn giáo; thăm, chúc mừng cơ sở thờ tự, lễ trọng tôn giáo … lượt. Hướng dẫn … ấp rà soát, thực hiện hương ước, quy ước; tổ chức … hội nghị Nhân dân, hội nghị thực hiện dân chủ ở cơ sở; tiếp nhận … ý kiến qua hòm thư góp ý, kênh phản ánh số; … ấp tổ chức bầu Trưởng ấp. Hoạt động nổi bật trong đồng bào dân tộc, tôn giáo: …."),
        Q("dc_thanhTra", "Hoạt động của Ban Thanh tra nhân dân, Ban Giám sát đầu tư của cộng đồng",
          "Nêu rõ số cuộc giám sát và số kiến nghị của Ban Thanh tra nhân dân; số công trình được Ban Giám sát đầu tư của cộng đồng giám sát; số tổ giám sát cộng đồng ở khu dân cư đang hoạt động.",
          "Ban Thanh tra nhân dân giám sát … cuộc, kiến nghị … nội dung; Ban Giám sát đầu tư của cộng đồng giám sát … công trình; duy trì … tổ giám sát cộng đồng ở khu dân cư."),
        Q("dc_tiepDan", "Công tác tiếp công dân, giải quyết đơn thư, hòa giải ở cơ sở",
          "Nêu rõ lượt tiếp công dân tại trụ sở MTTQ và lượt phối hợp tiếp công dân với Chủ tịch UBND xã; số đơn thư tiếp nhận (ghi 0 nếu không có), đã chuyển, đã giải quyết; số vụ việc hòa giải ở cơ sở toàn xã và số vụ hòa giải thành; việc nổi bật khác.",
          "Tiếp … lượt công dân tại trụ sở MTTQ, phối hợp tiếp công dân với Chủ tịch UBND xã … lượt; tiếp nhận … đơn khiếu nại, tố cáo, kiến nghị, phản ánh, đã chuyển cơ quan có thẩm quyền … đơn, đã được giải quyết … đơn. Hòa giải ở cơ sở (toàn xã) … vụ, hòa giải thành … vụ. Việc nổi bật khác: ….")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "DT", ten: "Đoàn TNCS Hồ Chí Minh", ngan: "Đoàn Thanh niên", mau: "#1565c0",
    nguoi: "Phó Chủ tịch MTTQ - Bí thư Đoàn xã và Ban Thường vụ Đoàn",
    sections: [
      { id: "DT1", ten: "A. Công tác Đoàn, Hội Liên hiệp Thanh niên, Đội", fields: [
        Q("dt_tuyenTruyen", "Công tác tuyên truyền, giáo dục chính trị, tư tưởng",
          "Nêu rõ tổng số cuộc tuyên truyền, giáo dục do Đoàn chủ trì hoặc phối hợp tổ chức; có bao nhiêu lượt đoàn viên, thanh thiếu nhi, Nhân dân tham dự; nội dung tuyên truyền, giáo dục chủ yếu; số thành viên Câu lạc bộ Lý luận trẻ và cốt cán nắm tình hình tư tưởng.",
          "Tổ chức … cuộc tuyên truyền, giáo dục (trong đó Đoàn chủ trì … cuộc), với … lượt đoàn viên, thanh thiếu nhi, Nhân dân tham dự. Câu lạc bộ Lý luận trẻ có … thành viên; … cốt cán nắm tình hình tư tưởng thanh thiếu niên. Nội dung tuyên truyền, giáo dục chủ yếu: …."),
        Q("dt_toChuc", "Công tác xây dựng tổ chức Đoàn, Hội Liên hiệp Thanh niên",
          "Nêu rõ số đoàn viên đầu kỳ, số kết nạp mới so với chỉ tiêu, số xóa tên, số trưởng thành Đoàn, tổng số đoàn viên hiện nay và số tổ chức Đoàn trực thuộc; số hội viên Hội Liên hiệp Thanh niên; số đoàn viên ưu tú giới thiệu cho Đảng và được kết nạp; số cuộc giám sát; khen thưởng.",
          "Đầu kỳ có … đoàn viên; kết nạp … đoàn viên (chỉ tiêu … đoàn viên); xóa tên … đoàn viên; trưởng thành Đoàn … đoàn viên; hiện có … đoàn viên trong … tổ chức Đoàn trực thuộc. Có … chi đoàn xếp loại hoàn thành tốt nhiệm vụ trở lên; tổng số thanh niên trên địa bàn … người. Hội Liên hiệp Thanh niên có … hội viên. Giới thiệu … đoàn viên ưu tú cho Đảng, … đồng chí được kết nạp. Giám sát do Đoàn chủ trì … cuộc. Được khen thưởng … tập thể, … cá nhân."),
        Q("dt_tinhNguyen", "Hoạt động tình nguyện, an sinh",
          "Nêu rõ lượt đoàn viên tham gia tình nguyện; số công trình, phần việc thanh niên và giá trị; chiều dài đường được vệ sinh, trồng hoa; số phần quà, giá trị quà do Đoàn vận động.",
          "Hoạt động tình nguyện thu hút … lượt đoàn viên, thanh niên; thực hiện … công trình, phần việc thanh niên trị giá … triệu đồng; vệ sinh, trồng hoa … m đường; trao … phần quà trị giá … triệu đồng."),
        Q("dt_khoiNghiep", "Hỗ trợ khởi nghiệp, việc làm, kỹ năng số",
          "Nêu rõ số dự án khởi nghiệp được hỗ trợ; số hộ thanh niên được vay vốn và số tiền; lượt tư vấn hướng nghiệp; số người được nâng cao ngoại ngữ, tin học; số ý kiến đưa lên \"Ngân hàng ý kiến sáng tạo\"; lượt hỗ trợ kỹ năng số, VNeID và số thanh thiếu nhi được nâng cao kỹ năng số.",
          "Hỗ trợ … dự án khởi nghiệp; bình xét cho … hộ thanh niên vay … triệu đồng; tư vấn hướng nghiệp, việc làm … lượt; … người được nâng cao ngoại ngữ, tin học; đưa … ý kiến lên \"Ngân hàng ý kiến sáng tạo\". Hỗ trợ kỹ năng số, kích hoạt VNeID … lượt; … thanh thiếu nhi được nâng cao kỹ năng số."),
        Q("dt_vanHoa", "Hoạt động văn hóa, thể thao, thiếu nhi, an ninh trật tự",
          "Nêu rõ lượt tham gia các hoạt động văn hóa, thể thao, thiếu nhi; số đội hình thanh niên xung kích giữ gìn an ninh trật tự và số thành viên; hoạt động nổi bật khác của Đoàn.",
          "Hoạt động văn hóa, thể thao, thiếu nhi thu hút … lượt; duy trì … đội hình thanh niên xung kích giữ gìn an ninh trật tự với … thành viên. Hoạt động nổi bật khác: …."),
        Q("dt_nhiemVu", "Nhiệm vụ trọng tâm kỳ tới của Đoàn",
          "Nêu các nhiệm vụ trọng tâm của Đoàn trong kỳ tới, mỗi dòng một việc. Bỏ trống thì robot tự đề xuất nhiệm vụ theo chức năng của Đoàn.",
          "Mỗi dòng một việc, ví dụ:\n- Tiếp tục …;\n- Tổ chức …;\n- Phối hợp …", { dong: true, kieu: "cuoi" })
      ]},
      { id: "DT2", mttq: true, ten: "B. Nhiệm vụ MTTQ giao cho cán bộ Đoàn: tuyên truyền, các cuộc vận động, phong trào thi đua, khu dân cư, Ngày hội Đại đoàn kết", fields: [
        Q("pt_tuyenTruyen", "Công tác tuyên truyền của Mặt trận, đấu tranh phản bác quan điểm sai trái",
          "Nêu rõ số cuộc tuyên truyền do Mặt trận, Ban Công tác Mặt trận ấp chủ trì (không tính các cuộc do các Hội chủ trì) và lượt người tham dự; chủ đề tuyên truyền trọng tâm; số tin, bài, hoạt động đấu tranh phản bác quan điểm sai trái.",
          "Mặt trận, Ban Công tác Mặt trận ấp chủ trì … cuộc tuyên truyền với … lượt người tham dự; thực hiện … tin, bài, hoạt động đấu tranh phản bác quan điểm sai trái, thù địch. Chủ đề tuyên truyền trọng tâm trong kỳ: …."),
        Q("pt_nongThon", "Xây dựng nông thôn mới, bảo vệ môi trường",
          "Nêu rõ số cuộc ra quân vệ sinh môi trường và lượt người tham gia; chiều dài đường được phát quang, trồng hoa; số cây xanh, cây hoa; số tổ hoa kiểng; số ấp có tuyến đường \"Sáng - xanh - sạch - đẹp - an toàn\"; số tiền, ngày công, đất Nhân dân đóng góp xây dựng nông thôn mới.",
          "Ra quân vệ sinh môi trường … cuộc với … lượt người; phát quang, trồng hoa … km đường; trồng … cây xanh, cây hoa; duy trì … tổ chăm sóc hoa kiểng với … thành viên; … ấp có tuyến đường \"Sáng - xanh - sạch - đẹp - an toàn\". Nhân dân đóng góp xây dựng nông thôn mới … triệu đồng, … ngày công, hiến … m² đất."),
        Q("pt_khuDanCu", "Xây dựng khu dân cư đoàn kết, Ngày hội Đại đoàn kết",
          "Nêu rõ số cuộc vận động tự quản, xây dựng đời sống văn hóa ở khu dân cư và lượt người tham dự; tỷ lệ hộ đăng ký gia đình văn hóa; số mô hình tự quản; số ấp tổ chức Ngày hội Đại đoàn kết toàn dân tộc và lượt người dự; số khu dân cư có công trình, phần việc tiêu biểu.",
          "Vận động tự quản, xây dựng đời sống văn hóa ở khu dân cư … cuộc với … lượt người; …% hộ đăng ký gia đình văn hóa; duy trì … tổ, mô hình tự quản. Có … ấp tổ chức Ngày hội Đại đoàn kết toàn dân tộc với … lượt người tham dự; … khu dân cư có công trình, phần việc tiêu biểu."),
        Q("pt_vanDong", "Các cuộc vận động, phong trào thi đua",
          "Nêu rõ kết quả Cuộc vận động \"Người Việt Nam ưu tiên dùng hàng Việt Nam\", phong trào \"Bình dân học vụ số\"; số hợp tác xã, tổ hợp tác, chi tổ hội nghề nghiệp, sản phẩm OCOP trên địa bàn; số phong trào thi đua được phát động, sơ kết; số điển hình tiên tiến được biểu dương; việc nổi bật khác.",
          "Tuyên truyền \"Người Việt Nam ưu tiên dùng hàng Việt Nam\" … cuộc với … lượt người, thu hút … lượt mua sắm hàng Việt; \"Bình dân học vụ số\" tổ chức … buổi với … lượt người. Toàn xã có … hợp tác xã, … tổ hợp tác, … chi, tổ hội nghề nghiệp, … sản phẩm OCOP đạt từ 3 sao. Phát động, sơ kết, tổng kết … phong trào thi đua; biểu dương … điển hình tiên tiến. Việc nổi bật khác: ….")
      ]}
    ]
  },
  /* ------------------------------------------------------ */
  {
    id: "CCB", ten: "Hội Cựu chiến binh (kèm Hội Chữ thập đỏ)", ngan: "Hội Cựu chiến binh", mau: "#6d4c41",
    nguoi: "Phó Chủ tịch MTTQ - Chủ tịch Hội CCB và công chức giúp việc Hội",
    sections: [
      { id: "CCB1", ten: "A. Nhiệm vụ của Hội Cựu chiến binh", fields: [
        Q("ccb_tuyenTruyen", "Công tác tuyên truyền, sinh hoạt, bảo vệ nền tảng tư tưởng của Đảng",
          "Nêu rõ tổng số cuộc sinh hoạt, tuyên truyền do Hội chủ trì hoặc phối hợp tổ chức; có bao nhiêu lượt cán bộ, hội viên, Nhân dân tham dự; nội dung sinh hoạt, tuyên truyền chủ yếu; số hoạt động bảo vệ nền tảng tư tưởng của Đảng.",
          "Tổ chức … cuộc sinh hoạt, tuyên truyền (trong đó Hội chủ trì … cuộc), với … lượt cán bộ, hội viên, Nhân dân tham dự; thực hiện … hoạt động bảo vệ nền tảng tư tưởng của Đảng. Nội dung sinh hoạt, tuyên truyền chủ yếu: …."),
        Q("ccb_toChuc", "Công tác xây dựng tổ chức Hội, phát triển hội viên",
          "Nêu rõ số hội viên đầu kỳ, số kết nạp mới so với chỉ tiêu, tổng số hội viên hiện nay (số là đảng viên) và số chi hội; số lớp tập huấn cán bộ Hội tham dự; tỷ lệ hội viên có bảo hiểm y tế; số cuộc giám sát do Hội chủ trì; số hội viên ưu tú giới thiệu cho Đảng; khen thưởng.",
          "Đầu kỳ có … hội viên; kết nạp mới … hội viên (chỉ tiêu … hội viên); hiện có … hội viên (trong đó … hội viên là đảng viên) trong … chi hội. Có … chi hội xếp loại hoàn thành tốt nhiệm vụ trở lên; đối tượng tập hợp theo điều lệ … người. Cán bộ Hội tham dự … lớp tập huấn; …% hội viên có bảo hiểm y tế. Giám sát do Hội chủ trì … cuộc. Giới thiệu … hội viên ưu tú cho Đảng. Được khen thưởng … tập thể, … cá nhân."),
        Q("ccb_anNinh", "Tham gia giữ gìn an ninh trật tự, hòa giải ở cơ sở",
          "Nêu rõ số cuộc tuần tra và lượt hội viên tham gia; số đối tượng được giáo dục, cảm hóa; số vụ hội viên tham gia hòa giải và số vụ thành; số nguồn tin có giá trị đã cung cấp; số quân nhân dự bị tham gia huấn luyện.",
          "Tuần tra … cuộc với … lượt hội viên; giáo dục, cảm hóa … đối tượng; tham gia hòa giải … vụ, hòa giải thành … vụ; cung cấp … nguồn tin có giá trị cho lực lượng chức năng; … quân nhân dự bị tham gia huấn luyện."),
        Q("ccb_kinhTe", "Phát triển kinh tế, giảm nghèo",
          "Nêu rõ số hộ hội viên nghèo, cận nghèo còn lại và số hộ thoát nghèo trong kỳ; vốn giúp nhau; số tổ, số hộ vay, dư nợ, tỷ lệ nợ quá hạn, nợ khoanh vốn ủy thác; số lao động được giải quyết việc làm.",
          "Toàn Hội còn … hộ nghèo, … hộ cận nghèo; … hộ thoát nghèo trong kỳ. Vốn giúp nhau … triệu đồng cho … hội viên; quản lý … tổ vay vốn ủy thác với … hộ, dư nợ … tỷ đồng, nợ quá hạn …%, nợ khoanh …%; giải quyết việc làm cho … lao động."),
        Q("ccb_anSinh", "Công tác an sinh, nhà \"Nghĩa tình đồng đội\", bảo vệ môi trường",
          "Nêu rõ số phần quà, giá trị quà do Hội vận động; số nhà \"Nghĩa tình đồng đội\" xây mới, sửa chữa và giá trị; số cây xanh, chiều dài phát hoang, trồng hoa; số hội viên được tư vấn sức khỏe; lượt hướng dẫn kỹ năng số; hoạt động nổi bật khác.",
          "Tặng … phần quà trị giá … triệu đồng; xây mới … căn, sửa chữa … căn nhà \"Nghĩa tình đồng đội\" trị giá … triệu đồng; trồng … cây xanh, phát hoang … km lộ giới, trồng hoa … km đường; tư vấn, khám sức khỏe cho … hội viên; hướng dẫn kỹ năng số … lượt hội viên. Hoạt động nổi bật khác của Hội: …."),
        Q("ccb_nhiemVu", "Nhiệm vụ trọng tâm kỳ tới của Hội",
          "Nêu các nhiệm vụ trọng tâm của Hội trong kỳ tới, mỗi dòng một việc. Bỏ trống thì robot tự đề xuất nhiệm vụ theo chức năng của Hội.",
          "Mỗi dòng một việc, ví dụ:\n- Tiếp tục …;\n- Tổ chức …;\n- Phối hợp …", { dong: true, kieu: "cuoi" })
      ]},
      { id: "CCB2", ten: "B. Hội Chữ thập đỏ (do cán bộ Hội Cựu chiến binh phụ trách)", fields: [
        Q("ctd_hoatDong", "Hoạt động của Hội Chữ thập đỏ",
          "Nêu rõ tổng số hội viên, số chi hội, số kết nạp mới; số phần quà nhân đạo, cứu trợ và giá trị; số đợt hiến máu, đơn vị máu tiếp nhận; lượt khám bệnh, cấp thuốc miễn phí; lượt tập huấn sơ cấp cứu; hoạt động nổi bật.",
          "Hội Chữ thập đỏ hiện có … hội viên trong … chi hội, kết nạp mới … hội viên; trao … phần quà nhân đạo, cứu trợ trị giá … triệu đồng; tổ chức … đợt hiến máu tình nguyện, tiếp nhận … đơn vị máu; khám bệnh, cấp thuốc miễn phí … lượt; tập huấn sơ cấp cứu, phòng chống thiên tai … lượt. Hoạt động nổi bật: ….")
      ]},
      { id: "CCB3", mttq: true, ten: "C. Nhiệm vụ MTTQ giao cho cán bộ Hội CCB: an sinh xã hội, Quỹ \"Vì người nghèo\", nhà Đại đoàn kết, sinh kế, đối ngoại nhân dân, quốc phòng - an ninh", fields: [
        Q("as_anSinh", "Công tác an sinh xã hội của Mặt trận",
          "Nêu rõ số phần quà, suất học bổng, suất ăn và giá trị do Mặt trận vận động (không tính phần các Hội đã báo cáo); doanh nghiệp, nhà hảo tâm tiêu biểu; số hộ nghèo, cận nghèo được giúp thoát nghèo; số hộ được cập nhật trên \"Bản đồ số an sinh xã hội\"; công tác cứu trợ đột xuất.",
          "Mặt trận vận động trao … phần quà, suất học bổng, suất ăn (trong đó … suất học bổng) trị giá … triệu đồng; giúp … hộ nghèo, cận nghèo vươn lên thoát nghèo; cập nhật thông tin … hộ trên \"Bản đồ số an sinh xã hội\". Doanh nghiệp, tổ chức, nhà hảo tâm tiêu biểu: …. Cứu trợ đột xuất (thiên tai, hỏa hoạn) : …."),
        Q("as_nha", "Nhà Đại đoàn kết, mô hình sinh kế, công trình dân sinh",
          "Nêu rõ số nhà Đại đoàn kết xây mới, sửa chữa và giá trị (gồm cả nhà do các Hội vận động, không tính nhà \"Nghĩa tình đồng đội\"); số nhà đang thi công, số hồ sơ đề nghị hỗ trợ; nguồn hỗ trợ; số mô hình sinh kế, số hộ được hỗ trợ và giá trị; số công trình dân sinh được vận động và giá trị.",
          "Hỗ trợ xây mới … căn, sửa chữa … căn nhà Đại đoàn kết trị giá … triệu đồng; … căn đang thi công; lập … hồ sơ đề nghị hỗ trợ. Xây dựng … mô hình sinh kế \"3 chung\", hỗ trợ … hộ với tổng giá trị … triệu đồng; vận động xây dựng … công trình dân sinh trị giá … triệu đồng. Nguồn hỗ trợ nhà: …."),
        Q("dn_doiNgoai", "Công tác đối ngoại nhân dân, quốc phòng - an ninh",
          "Nêu rõ số cuộc tuyên truyền đối ngoại nhân dân, chủ quyền biên giới, biển đảo và lượt người tham dự; số tiền kiều bào hỗ trợ; quà tặng vùng biên giới, biển đảo; kết quả giao quân so với chỉ tiêu; quà hậu phương quân đội; số người được giúp tái hòa nhập cộng đồng; số camera an ninh, mô hình tự quản về an ninh trật tự; việc nổi bật khác.",
          "Tuyên truyền đối ngoại nhân dân, chủ quyền biên giới, biển đảo … cuộc với … lượt người; kiều bào hỗ trợ an sinh … triệu đồng; tặng … phần quà vùng biên giới, biển đảo trị giá … triệu đồng. Giao quân … thanh niên (chỉ tiêu … thanh niên); tặng … phần quà hậu phương quân đội trị giá … triệu đồng; giúp đỡ … người tái hòa nhập cộng đồng; … camera an ninh hoạt động; … mô hình tự quản về an ninh trật tự. Việc nổi bật khác: ….")
      ]}
    ]
  }
];

/* Tra cứu nhanh */
var FIELD_INDEX = {};
var CAU_HOI = {};
(function () {
  SCHEMA.forEach(function (g) {
    g.sections.forEach(function (s) {
      CAU_HOI[s.id] = s.fields;
      s.fields.forEach(function (f) {
        f.org = g.id; f.sec = s.id; f.mttq = !!s.mttq; if (s.L) f.L = true;
        FIELD_INDEX[f.k] = f;
      });
    });
  });
})();
function khoaCauHoi(q) { return [q.k]; }
function demTruong(orgId) {
  var n = 0; SCHEMA.forEach(function (g) { if (!orgId || g.id === orgId) g.sections.forEach(function (s) { n += s.fields.length; }); });
  return n;
}

/* ==========================================================
   YÊU CẦU TỐI THIỂU CỦA TỪNG MỤC (robot tự đánh giá khi đơn vị viết)
   - Mỗi ý: [tên ý cần nêu, mẫu nhận biết]; dấu # nghĩa là "một con số"
   - MUC_CAN: 0 = không bắt buộc; 1 = nên có (chỉ nhắc nhẹ);
     không ghi = bắt buộc (bỏ trống thì cảnh báo "chưa viết")
   ========================================================== */
var TIEN = "#(triệu|tỷ|nghìn|ngàn|đồng)";
var YC_TUYEN_TRUYEN = [["Số cuộc tuyên truyền, sinh hoạt", "#(cuộc|buổi|đợt|lớp|hội nghị)"], ["Số lượt người tham dự", "#(lượt|người|hội viên|đoàn viên)"], ["Nội dung tuyên truyền chủ yếu", "nội dung|chủ đề|chuyên đề|tuyên truyền (về|các|chủ trương|nghị quyết|pháp luật|chính sách)|về (chủ trương|nghị quyết|pháp luật|chính sách|bầu cử|phòng|an toàn|kỹ thuật|kiến thức)"]];
var YC_HOI_VIEN = [["Số kết nạp mới", "kết nạp|phát triển (mới )?#|#(hội viên|đoàn viên) mới"], ["Tổng số hiện có", "hiện có|tổng số|hiện nay|nâng tổng|toàn (hội|đoàn) (có|hiện)"]];
var YEU_CAU = {
  mt_tinhHinh: [["Tình hình tư tưởng Nhân dân", "tư tưởng|tâm trạng|dư luận|đồng thuận|tin tưởng|phấn khởi"], ["Khó khăn hoặc vấn đề Nhân dân quan tâm", "khó khăn|quan tâm|kiến nghị|bức xúc|vướng mắc|phản ánh"]],
  mt_chiDao: [["Số văn bản đã ban hành", "#(kế hoạch|báo cáo|văn bản|công văn|thông báo|hướng dẫn|tờ trình|chương trình|quyết định)"], ["Số cuộc họp, hội nghị", "#(cuộc|hội nghị|phiên|buổi)"]],
  mt_toChuc: [["Kết quả công tác tổ chức, cán bộ, kiểm tra hoặc thi đua", "kiện toàn|bồi dưỡng|tập huấn|kiểm tra|khen thưởng|hiệp thương|thi đua"]],
  mt_quy: [["Số tiền vận động", "vận động"], ["Số tiền đã chi, hỗ trợ", "(^|[^a-zà-ỹđ])chi([^a-zà-ỹđ]|$)|hỗ trợ|cấp|trao"], ["Số tiền cụ thể", TIEN]],
  mt_cds: [["Số tin, bài, video đăng tải", "#(tin|bài|video|lượt)"]],
  mt_chiTieu: [["Kết quả từng chỉ tiêu (đạt, vượt, chưa đạt)", "đạt|vượt|chưa đạt|kết quả"]],
  mt_hanChe: [], mt_nguyenNhan: [], mt_baiHoc: [], mt_uuDiem: [], mt_kienNghi: [], mt_canCu: [], mt_nhiemVu: [],
  nd_tuyenTruyen: YC_TUYEN_TRUYEN, pn_tuyenTruyen: YC_TUYEN_TRUYEN, dt_tuyenTruyen: YC_TUYEN_TRUYEN, ccb_tuyenTruyen: YC_TUYEN_TRUYEN,
  nd_toChuc: YC_HOI_VIEN, pn_toChuc: YC_HOI_VIEN, dt_toChuc: YC_HOI_VIEN, ccb_toChuc: YC_HOI_VIEN,
  nd_sxkd: [["Số hộ sản xuất, kinh doanh giỏi", "#hộ"], ["Mô hình, tổ hợp tác, hợp tác xã", "mô hình|tổ hợp tác|hợp tác xã|câu lạc bộ|liên kết|tổ hội nghề nghiệp"]],
  nd_von: [["Dư nợ hoặc vốn giải ngân", "dư nợ|giải ngân|cho vay|vay vốn|vốn"], ["Số tiền cụ thể", TIEN], ["Số hộ vay", "#(hộ|hội viên|thành viên)"]],
  nd_anSinh: [["Kết quả an sinh, hỗ trợ hội viên", "quà|hỗ trợ|công trình|thăm|tặng|đóng góp|hiến|giúp"]],
  gs_giamSat: [["Số cuộc giám sát", "#(cuộc|chương trình|đợt)"], ["Nội dung giám sát", "giám sát[^.;]{0,30}(về|việc|công tác|tình hình|thực hiện|chính sách|chuyên đề)|nội dung"], ["Kiến nghị sau giám sát", "kiến nghị|đề xuất"]],
  tx_cuTri: [["Số hội nghị tiếp xúc cử tri, đối thoại", "#(hội nghị|cuộc|điểm|buổi)"], ["Số lượt cử tri, người tham dự", "#(lượt|cử tri|người)"], ["Số ý kiến, kiến nghị", "#(ý kiến|kiến nghị|nội dung)|không có (ý kiến|kiến nghị)"]],
  dv_danVan: [["Mô hình “Dân vận khéo” hoặc nắm tình hình Nhân dân", "dân vận khéo|mô hình|nắm tình hình|dư luận|tình hình nhân dân"]],
  pn_chamLo: [["Số quà, suất hỗ trợ", "#(phần|suất|lượt|bộ)"], ["Giá trị hỗ trợ", TIEN]],
  pn_kinhTe: [["Tổ, nhóm, mô hình hỗ trợ kinh tế", "tổ|nhóm|câu lạc bộ|mô hình|hộ kinh doanh"], ["Vốn vay, dư nợ", "vốn|vay|dư nợ"]],
  pn_giaDinh: [["Kết quả xây dựng gia đình, môi trường hoặc chuyển đổi số", "gia đình|5 không|môi trường|đường hoa|chuyển đổi số|kỹ năng số|bình đẳng giới|bạo lực"]],
  nct_hoatDong: [["Số hội viên hoặc số hoạt động", "#(hội viên|cuộc|người|lượt|phần|chi hội)"], ["Hoạt động chăm sóc, phát huy vai trò người cao tuổi", "chúc thọ|mừng thọ|thăm|quà|khám|câu lạc bộ|sinh hoạt|tuyên truyền"]],
  dc_danToc: [["Công tác dân tộc, tôn giáo", "tôn giáo|dân tộc|chức sắc|chức việc|thờ tự|người có uy tín|lễ"], ["Thực hiện dân chủ ở cơ sở", "dân chủ|hương ước|quy ước|hội nghị nhân dân|góp ý|trưởng ấp|hòm thư"]],
  dc_thanhTra: [["Hoạt động giám sát của Ban Thanh tra nhân dân, Ban Giám sát đầu tư của cộng đồng", "giám sát|thanh tra|công trình"]],
  dc_tiepDan: [["Số lượt tiếp công dân", "tiếp công dân|tiếp[^.;]*#lượt|#lượt[^.;]*tiếp"], ["Đơn thư tiếp nhận, giải quyết", "đơn|thư"], ["Hòa giải ở cơ sở", "hòa giải"]],
  dt_tinhNguyen: [["Hoạt động, công trình tình nguyện", "tình nguyện|công trình|phần việc|ra quân|vệ sinh|trồng|hiến máu"]],
  dt_khoiNghiep: [["Hỗ trợ khởi nghiệp, việc làm hoặc kỹ năng số", "khởi nghiệp|việc làm|vay|hướng nghiệp|kỹ năng số|vneid|tin học|ngoại ngữ|sáng kiến"]],
  dt_vanHoa: [["Hoạt động văn hóa, thể thao, thiếu nhi hoặc giữ gìn an ninh trật tự", "văn hóa|văn nghệ|thể thao|thiếu nhi|đội viên|an ninh|xung kích|vui chơi"]],
  pt_tuyenTruyen: YC_TUYEN_TRUYEN,
  pt_nongThon: [["Kết quả xây dựng nông thôn mới, bảo vệ môi trường", "nông thôn mới|môi trường|vệ sinh|trồng|đường|đóng góp|hiến đất|ngày công"]],
  pt_khuDanCu: [["Xây dựng khu dân cư, Ngày hội Đại đoàn kết", "khu dân cư|ấp|ngày hội|gia đình văn hóa|tự quản"]],
  pt_vanDong: [["Kết quả các cuộc vận động, phong trào thi đua", "vận động|phong trào|hàng việt|bình dân học vụ số|ocop|thi đua|điển hình|hợp tác xã"]],
  ccb_anNinh: [["Tham gia giữ gìn an ninh trật tự, hòa giải", "tuần tra|an ninh|trật tự|cảm hóa|giáo dục|nguồn tin|hòa giải"]],
  ccb_kinhTe: [["Kết quả giảm nghèo, vốn vay, việc làm", "nghèo|vốn|vay|dư nợ|việc làm|giúp nhau"]],
  ccb_anSinh: [["Quà, nhà “Nghĩa tình đồng đội” hoặc bảo vệ môi trường", "quà|nhà|nghĩa tình đồng đội|cây|môi trường|khám|sức khỏe"]],
  ctd_hoatDong: [["Hoạt động nhân đạo, hiến máu, cứu trợ", "nhân đạo|hiến máu|cứu trợ|quà|khám|sơ cấp cứu|hội viên"]],
  as_anSinh: [["Số quà, suất hỗ trợ", "#(phần|suất|lượt|hộ)"], ["Giá trị hỗ trợ", TIEN]],
  as_nha: [["Số nhà Đại đoàn kết xây mới, sửa chữa", "#căn|nhà"]],
  dn_doiNgoai: [["Đối ngoại nhân dân hoặc quốc phòng - an ninh", "đối ngoại|biên giới|biển đảo|giao quân|nhập ngũ|hậu phương|quân đội|an ninh|camera|tái hòa nhập|kiều bào"]]
};
var MUC_CAN = { mt_canCu: 0, mt_uuDiem: 0, mt_kienNghi: 0, mt_hanChe: 1, mt_nguyenNhan: 1, mt_baiHoc: 1, mt_nhiemVu: 1, nd_nhiemVu: 1, pn_nhiemVu: 1, dt_nhiemVu: 1, ccb_nhiemVu: 1 };
/* các mục không bắt buộc có con số */
var KHONG_CAN_SO = ["mt_canCu", "mt_tinhHinh", "mt_uuDiem", "mt_hanChe", "mt_nguyenNhan", "mt_baiHoc", "mt_kienNghi", "mt_nhiemVu", "nd_nhiemVu", "pn_nhiemVu", "dt_nhiemVu", "ccb_nhiemVu", "dv_danVan", "dc_danToc", "pt_khuDanCu"];
(function () {
  Object.keys(FIELD_INDEX).forEach(function (k) {
    var f = FIELD_INDEX[k];
    f.can = MUC_CAN[k] === undefined ? 2 : MUC_CAN[k];
    f.canSo = KHONG_CAN_SO.indexOf(k) < 0;
    f.yc = (YEU_CAU[k] || []).map(function (y) { return { t: y[0], re: new RegExp(y[1].replace(/#/g, "\\d[\\d.,]*\\s*"), "i") }; });
  });
})();

/* ==========================================================
   TỪ KHÓA NHẬN BIẾT TỪNG MỤC khi robot đọc file báo cáo đơn vị gửi lên
   ========================================================== */
var KW_TT = "tuyên truyền|tập huấn|sinh hoạt chuyên đề|phổ biến|quán triệt|học tập nghị quyết|giáo dục chính trị|truyền thông";
var KW_TC = "kết nạp|phát triển (hội viên|đoàn viên)|tổng số hội viên|tổng số đoàn viên|hiện có \\d|chi hội|chi đoàn|tổ hội|xây dựng tổ chức|củng cố|kiện toàn|hội phí|đoàn phí|sinh hoạt chi|xếp loại|giới thiệu.{0,20}(đảng|kết nạp đảng)|đảng viên mới";
var KW_NV = "phương hướng|nhiệm vụ (trọng tâm|tháng|quý|năm|thời gian|kỳ|trong thời gian)|nhiệm vụ .{0,30}(tới|tiếp theo)|thời gian tới|kỳ tới";
var KHOA = {
  mt_canCu: "^(thực hiện|căn cứ|triển khai)", mt_tinhHinh: "tình hình (chung|kinh tế|tư tưởng|nhân dân)|đặc điểm tình hình|tư tưởng nhân dân|thuận lợi|khó khăn chung",
  mt_chiDao: "công tác chỉ đạo|ban hành|hướng dẫn|triển khai|họp ban thường trực|hội nghị ủy ban|giao ban|kế hoạch số",
  mt_toChuc: "hiệp thương|kiện toàn|công tác cán bộ|kiểm tra|thi đua|khen thưởng|bồi dưỡng|tổ chức bộ máy",
  mt_quy: "quỹ.{0,3}vì người nghèo|quỹ cứu trợ|vận động quỹ|thu quỹ|chi quỹ|kế toán",
  mt_cds: "chuyển đổi số|fanpage|zalo|mạng xã hội|không gian mạng|mặt trận số|tin bài|tin, bài|video",
  mt_chiTieu: "chỉ tiêu|kết quả thực hiện nghị quyết", mt_uuDiem: "ưu điểm|kết quả nổi bật|mặt làm được|đánh giá chung",
  mt_hanChe: "hạn chế|tồn tại|khuyết điểm|chưa đạt", mt_nguyenNhan: "nguyên nhân", mt_baiHoc: "bài học",
  mt_kienNghi: "kiến nghị|đề xuất", mt_nhiemVu: KW_NV,
  nd_tuyenTruyen: KW_TT, pn_tuyenTruyen: KW_TT + "|văn hóa|văn nghệ", dt_tuyenTruyen: KW_TT + "|tư tưởng|đạo đức|lối sống", ccb_tuyenTruyen: KW_TT + "|nền tảng tư tưởng|bộ đội cụ hồ",
  nd_toChuc: KW_TC, pn_toChuc: KW_TC, dt_toChuc: KW_TC + "|hội liên hiệp thanh niên|đội thiếu niên", ccb_toChuc: KW_TC,
  nd_sxkd: "sản xuất,? kinh doanh giỏi|sxkd|hợp tác xã|tổ hợp tác|kinh tế tập thể|mô hình|liên kết|tiêu thụ|nông sản|chuyển giao|khoa học kỹ thuật",
  nd_von: "vốn|dư nợ|giải ngân|cho vay|ủy thác|ngân hàng chính sách|quỹ hỗ trợ nông dân|nợ quá hạn|bảo hiểm",
  nd_anSinh: "an sinh|nông thôn mới|môi trường|chuyển đổi số|tặng quà|thăm hỏi|hiến đất|ngày công",
  gs_giamSat: "giám sát|phản biện|góp ý xây dựng đảng|góp ý.{0,20}chính quyền", tx_cuTri: "cử tri|tiếp xúc|đối thoại", dv_danVan: "dân vận|nắm tình hình|dư luận",
  pn_chamLo: "trẻ em|học bổng|mẹ đỡ đầu|phụ nữ (nghèo|khó khăn|đơn thân)|chăm lo|bảo trợ|hoàn cảnh khó khăn|phần quà",
  pn_kinhTe: "phát triển kinh tế|khởi nghiệp|vốn|cho vay|dư nợ|tổ tiết kiệm|tổ vay vốn|hợp tác xã|tổ hợp tác",
  pn_giaDinh: "gia đình|5 không|3 sạch|bình đẳng giới|bạo lực|môi trường|đường hoa|chuyển đổi số|kỹ năng số",
  nct_hoatDong: "người cao tuổi|mừng thọ|chúc thọ|dưỡng sinh|hội viên cao tuổi",
  dc_danToc: "tôn giáo|dân tộc|chức sắc|chức việc|cơ sở thờ tự|dân chủ ở cơ sở|thực hiện dân chủ|hương ước|quy ước|người có uy tín",
  dc_thanhTra: "thanh tra nhân dân|giám sát đầu tư của cộng đồng|ban giám sát đầu tư", dc_tiepDan: "tiếp công dân|đơn thư|khiếu nại|tố cáo|hòa giải",
  dt_tinhNguyen: "tình nguyện|công trình thanh niên|phần việc thanh niên|hiến máu|mùa hè xanh|chủ nhật xanh|ra quân",
  dt_khoiNghiep: "khởi nghiệp|việc làm|hướng nghiệp|kỹ năng số|bình dân học vụ số|lập nghiệp|vay vốn|sáng tạo",
  dt_vanHoa: "văn hóa|văn nghệ|thể thao|thiếu nhi|đội viên|an ninh trật tự|xung kích|ma túy|vui chơi",
  pt_tuyenTruyen: "tuyên truyền|phản bác|quan điểm sai trái|thông tin xấu độc|bảo vệ nền tảng|vận động nhân dân",
  pt_nongThon: "nông thôn mới|đô thị văn minh|môi trường|vệ sinh|chủ nhật xanh|đường hoa|hiến đất|ngày công",
  pt_khuDanCu: "khu dân cư|ngày hội đại đoàn kết|gia đình văn hóa|ấp văn hóa|tự quản",
  pt_vanDong: "cuộc vận động|ưu tiên dùng hàng việt|phong trào thi đua|bình dân học vụ số|ocop|điển hình tiên tiến",
  ccb_anNinh: "an ninh|trật tự|tuần tra|hòa giải|tội phạm|ma túy|cảm hóa|nguồn tin",
  ccb_kinhTe: "phát triển kinh tế|giảm nghèo|vốn|cho vay|dư nợ|việc làm|giúp nhau|làm giàu",
  ccb_anSinh: "nghĩa tình đồng đội|tặng quà|thăm hỏi|an sinh|môi trường|trồng cây|sức khỏe",
  ctd_hoatDong: "chữ thập đỏ|nhân đạo|hiến máu|cứu trợ|sơ cấp cứu|tết nhân ái",
  as_anSinh: "an sinh|quỹ.{0,3}vì người nghèo|tặng quà|hộ nghèo|cận nghèo|học bổng|bảo hiểm y tế|cứu trợ|chăm lo tết",
  as_nha: "nhà đại đoàn kết|nhà tình thương|nhà tạm|nhà dột nát|sinh kế|công trình dân sinh",
  dn_doiNgoai: "đối ngoại|quốc phòng|quân sự|giao quân|nhập ngũ|biên giới|biển đảo|hậu phương quân đội|kiều bào",
  nd_nhiemVu: KW_NV, pn_nhiemVu: KW_NV, dt_nhiemVu: KW_NV, ccb_nhiemVu: KW_NV
};
(function () {
  Object.keys(FIELD_INDEX).forEach(function (k) { if (KHOA[k]) FIELD_INDEX[k].khoa = new RegExp(KHOA[k], "g"); });
})();

/* ==========================================================
   ROBOT VIẾT BÁO CÁO - BỘ MÁY GHÉP, BIÊN TẬP VÀ TỰ KIỂM TRA
   Đơn vị viết đoạn văn trả lời cho từng mục; robot xếp vào đúng
   đề mục báo cáo, chuẩn hóa câu chữ, cách viết số, dấu câu.
   Nguyên tắc: mọi con số trong báo cáo đều lấy từ nội dung các đơn vị
   đã viết; không thêm số liệu, sự việc từ bên ngoài.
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
  /* ================= CHUẨN HÓA ĐOẠN VĂN CÁN BỘ VIẾT ================= */
  /* đơn vị đếm: số dưới 10 viết thêm số 0 ở đầu (05 cuộc) */
  var DV_DEM = ["cuộc họp", "cuộc", "lượt", "hội viên", "đoàn viên", "đảng viên", "thành viên", "hộ", "căn", "người", "chi hội", "chi đoàn", "chi, tổ hội", "tổ hợp tác",
    "tổ", "nhóm", "mô hình", "hội nghị", "kế hoạch", "báo cáo", "văn bản", "kiến nghị", "ý kiến", "nội dung", "phần quà", "phần", "suất", "đơn", "vụ", "ấp", "khu dân cư",
    "công trình", "dự án", "lớp", "buổi", "đợt", "câu lạc bộ", "đồng chí", "tập thể", "cá nhân", "phiếu", "tin", "bài", "sản phẩm", "điển hình", "phong trào", "hồ sơ",
    "camera", "cây", "ngày công", "lao động", "thanh niên", "trẻ em", "em", "học sinh", "tổ chức", "hợp tác xã", "nguồn tin", "đối tượng", "đơn vị máu", "đơn vị", "bộ",
    "lần", "gia đình", "chương trình", "đội hình", "đội", "trường hợp", "chuyến", "xe", "điểm", "fanpage", "trang", "video", "cơ sở", "thôn", "hội thi", "giải", "lá cờ", "cờ"];
  /* đơn vị đo: giữ nguyên, không thêm số 0 */
  var DV_DO = ["triệu đồng", "tỷ đồng", "nghìn đồng", "ngàn đồng", "đồng", "ha", "km", "m²", "m2", "mét", "m", "kg", "tấn", "tạ", "lít"];
  function reDV(ds) { return ds.slice().sort(function (a, b) { return b.length - a.length; }).map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"); }
  var RE_SO = new RegExp("(^|[^\\d.,/\\-:A-Za-zÀ-ỹ])(\\d+(?:[.,]\\d+)*)(\\s?%|\\s(?:" + reDV(DV_DEM.concat(DV_DO)) + ")(?![A-Za-zÀ-ỹđĐ0-9]))", "g");
  function chuanSo(s) {
    return String(s).replace(RE_SO, function (m, truoc, so, sau) {
      var dv = sau.trim(), t = so;
      if (/^\d+$/.test(so)) {
        var n = Number(so);
        if (so.length >= 4 && so.charAt(0) !== "0") t = fmtNum(n);
        else if (so.length === 1 && n > 0 && DV_DEM.indexOf(dv) >= 0) t = "0" + so;
      } else if (/^\d+\.\d{1,2}$/.test(so)) t = so.replace(".", ",");
      else if (/^\d{4,}(,\d+)$/.test(so)) { var p = so.split(","); t = fmtNum(Number(p[0])) + "," + p[1]; }
      if (dv === "%") sau = "%";
      return truoc + t + sau;
    });
  }
  /* bỏ các phần còn để "…" (chỗ trống chưa điền trong câu gợi ý) */
  function boCho(s, dem) {
    s = String(s); dem = dem || { n: 0 };
    if (s.indexOf("…") < 0) return s;
    /* trong ngoặc: bỏ các vế (ngăn bởi dấu ;) còn "…" */
    s = s.replace(/\s*\(([^()]*)\)/g, function (m, trong) {
      if (trong.indexOf("…") < 0) return m;
      var phan = trong.split(/;\s*/), trongDo = /^\s*trong đó\s/i.test(phan[0]);
      var giu = phan.filter(function (x) { return x.indexOf("…") < 0 && x.trim(); });
      dem.n += phan.length - giu.length;
      if (giu.length && trongDo && !/^\s*trong đó\s/i.test(giu[0])) giu[0] = "trong đó " + giu[0].trim();
      return giu.length ? " (" + giu.join("; ") + ")" : "";
    });
    /* các vế câu ngăn bởi dấu . hoặc ; : bỏ vế còn "…" */
    var manh = s.split(/([.;])\s+/), ra = [];
    for (var i = 0; i < manh.length; i += 2) {
      var cau = manh[i], dau = manh[i + 1] || "";
      if (cau.indexOf("…") >= 0) {
        /* giữ phần đầu câu đến trước vế còn "…", nếu phần đó có số liệu; không thì bỏ cả vế */
        var vt = cau.split(/,\s+/), dauCau = [];
        for (var j = 0; j < vt.length && vt[j].indexOf("…") < 0; j++) dauCau.push(vt[j]);
        dem.n++;
        if (!dauCau.length || !/\d/.test(dauCau.join(" "))) { if (dau === "." && ra.length && ra[ra.length - 1].dau === ";") ra[ra.length - 1].dau = "."; continue; }
        cau = dauCau.join(", ").replace(/\s+(và|với|cho|của|trong|gồm|đạt|là)$/i, "");
      }
      ra.push({ cau: cau.trim(), dau: dau });
    }
    return ra.map(function (x, i) {
      var t = (i === 0 || ra[i - 1].dau === ".") ? capFirst(x.cau) : x.cau;
      return t + x.dau;
    }).join(" ").replace(/[;,]\s*$/, ".").trim();
  }
  function suaCau(s, dem) {
    var t = boCho(String(s || "").replace(/\s+/g, " ").trim(), dem);
    if (!t || !/[0-9A-Za-zÀ-ỹđĐ]/.test(t)) return "";
    LOI_TRINH_BAY.forEach(function (r) {
      if (r.only) t = t.replace(r.re, function (m, w) { return r.only.test(m) ? w : m; });
      else t = t.replace(r.re, r.to);
    });
    t = chuanSo(t).trim().replace(/^[-+•*–]\s*/, "");
    return capFirst(t);
  }
  function ketThuc(t, dau) { t = t.replace(/[\s.;,:]+$/, ""); return t + dau; }
  /* tách đoạn trả lời thành các đoạn văn và gạch đầu dòng của báo cáo */
  function tachDoan(raw, laDong, dem) {
    var dong = String(raw || "").replace(/\r/g, "").split(/\n+/), ra = [];
    dong.forEach(function (l) {
      var gach = /^\s*([-+•*–]|\d{1,2}[.)])\s+/.test(l);
      var t = suaCau(l.replace(/^\s*([-+•*–]|\d{1,2}[.)])\s+/, ""), dem);
      if (!t) return;
      ra.push({ t: (gach || laDong) ? "bullet" : "p", text: t });
    });
    /* chấm câu: gạch đầu dòng kết thúc bằng ";", dòng cuối của nhóm bằng "." */
    ra.forEach(function (b, i) {
      if (b.t === "bullet") { var cuoi = !ra[i + 1] || ra[i + 1].t !== "bullet"; b.text = "- " + ketThuc(b.text, cuoi ? "." : ";"); }
      else if (!/[.:!?]$/.test(b.text)) b.text = ketThuc(b.text, ".");
    });
    return ra;
  }
  /* thêm chủ ngữ khi đoạn văn mở đầu bằng động từ: "Tổ chức 12 cuộc..." -> "Hội Nông dân xã tổ chức 12 cuộc..." */
  var RE_DONG_TU = /^(Tổ chức|Phối hợp|Triển khai|Thực hiện|Vận động|Phát triển|Kết nạp|Duy trì|Tham gia|Hỗ trợ|Chỉ đạo|Ban hành|Tuyên truyền|Thăm|Trao|Tặng|Xây dựng|Quản lý|Hướng dẫn|Tiếp nhận|Tiếp tục|Giám sát|Chủ trì|Ra quân|Hoàn thành|Cử|Kiện toàn|Đăng tải|Giải ngân|Cung ứng|Thu gom|Phát động|Biểu dương|Giúp|Chăm lo|Lập|Cập nhật|Bình xét|Giới thiệu|Đã|Luôn|Thường xuyên|Tích cực|Chủ động|Kịp thời)\s/;
  function chuThe(text, cn) {
    if (!cn || !RE_DONG_TU.test(text)) return text;
    return cn + " " + lowFirst(text);
  }

  /* ---------------- Ngữ cảnh viết báo cáo ---------------- */
  function Ctx(data, cfg, ky, opt) {
    this.d = data || {}; this.cfg = cfg || {}; this.ky = ky; this.opt = opt || {};
    this.full = true;
    this.rng = mulberry32(this.opt.seed || 1);
    this.used = {}; this.allowed = {}; this.computed = []; this.linhVuc = []; this.bo = {}; this.thieuPhan = [];
  }
  Ctx.prototype.allow = function (v) { var key = String(Math.round(v * 1e6) / 1e6); this.allowed[key] = true; };
  Ctx.prototype.allowText = function (s) {
    var self = this;
    String(s || "").replace(/\d+(?:[.,]\d+)*/g, function (tok) { self.allow(parseVN(tok)); if (/^\d+\.\d{1,2}$/.test(tok)) self.allow(Number(tok)); return tok; });
  };
  Ctx.prototype.co = function (k) {
    var f = FIELD_INDEX[k], x = this.d[k];
    if (!f || (f.L && !this.ky.lon)) return false;
    if (khongPhatSinh(x)) return false;
    return !!suaCau(Array.isArray(x) ? x.join("\n") : (x == null ? "" : String(x)).replace(/\n/g, " "));
  };
  Ctx.prototype.doan = function (k) {
    if (!this.co(k)) return [];
    var f = FIELD_INDEX[k], x = this.d[k];
    this.used[k] = true;
    var raw = Array.isArray(x) ? x.join("\n") : String(x);
    this.allowText(raw);
    var dem = { n: 0 }, ra = tachDoan(raw, f.dong, dem);
    if (dem.n) this.bo[k] = dem.n;
    return ra;
  };
  Ctx.prototype.dong = function (k) {
    /* các dòng (không gạch đầu dòng, không dấu cuối) để tự trình bày */
    return this.doan(k).map(function (b) { return b.text.replace(/^- /, "").replace(/[.;:]$/, ""); });
  };
  Ctx.prototype.pick = function (arr) { return arr[Math.floor(this.rng() * arr.length)]; };
  Ctx.prototype.K = function (s) { this.allowText(s); return s; };

  /* chủ ngữ dùng khi đoạn văn mở đầu bằng động từ */
  var CHU_NGU = {
    MT: ["Ban Thường trực Ủy ban MTTQ Việt Nam xã", "Ủy ban MTTQ Việt Nam xã", "Mặt trận xã"],
    ND: ["Hội Nông dân xã", "Ban Chấp hành Hội Nông dân xã"],
    PN: ["Hội Liên hiệp Phụ nữ xã", "Hội Phụ nữ xã"],
    DT: ["Đoàn xã", "Ban Chấp hành Đoàn xã"],
    CCB: ["Hội Cựu chiến binh xã", "Ban Chấp hành Hội Cựu chiến binh xã"],
    NCT: ["Hội Người cao tuổi xã"], CTD: ["Hội Chữ thập đỏ xã"]
  };

  /* ================= SINH BÁO CÁO ================= */
  function viet(data, cfg, kyIn, opt) {
    var ky = kyInfo(kyIn);
    var c = new Ctx(data, cfg, ky, opt);
    var xa = (cfg && cfg.tenXa) || "Trường Khánh";
    var B = [];
    var cntH1 = 0, cntH2 = 0, cntH3 = 0;
    c.allow(ky.nam); c.allow(ky.namToi); c.allow(ky.so);
    (ky.thangToi || []).forEach(function (t) { c.allow(t); });
    c.allowText(ky.ten + " " + ky.toi);

    function P(text, kind) { if (text) B.push({ t: kind || "p", text: text }); }
    var tieuDeHT = [];
    function sec(level, title, fn) {
      var saveH2 = cntH2, saveH3 = cntH3;
      var hIndex = B.length; B.push(null);
      if (level === 1) { cntH2 = 0; } if (level === 2) { cntH3 = 0; }
      tieuDeHT.push(title); fn(); tieuDeHT.pop();
      if (B.length === hIndex + 1) { B.splice(hIndex, 1); cntH2 = saveH2; cntH3 = saveH3; return false; }
      var label;
      if (level === 1) { cntH1++; label = LA_MA[cntH1] + ". " + title.toUpperCase(); }
      else if (level === 2) { cntH2++; label = cntH2 + ". " + title; }
      else { cntH3++; label = String.fromCharCode(96 + cntH3) + ") " + title; }
      B[hIndex] = { t: "h" + level, text: label };
      return true;
    }
    /* đưa nội dung một mục vào báo cáo; đoạn đầu có thể thêm chủ ngữ */
    function dua(keys, cn, linhVuc) {
      var co = false, dau = true;
      keys.forEach(function (k) {
        var ds = c.doan(k), f = FIELD_INDEX[k];
        /* phần bắt buộc nhưng đơn vị chưa viết: ghi lại để cảnh báo báo cáo thiếu phần */
        if (!ds.length && f && f.can === 2 && !(f.L && !ky.lon) && !khongPhatSinh(data[k])) c.thieuPhan.push({ phan: tieuDeHT.join(" › "), k: k });
        ds.forEach(function (b) {
          var t = b.text;
          if (dau && b.t === "p" && cn && c.rng() < 0.7) t = chuThe(t, c.pick(CHU_NGU[cn]));
          dau = false; co = true;
          B.push({ t: b.t, text: t, k: k, phan: tieuDeHT[tieuDeHT.length - 1] || "" });
        });
      });
      if (co && linhVuc) c.linhVuc.push(linhVuc);
      return co;
    }

    /* ---------- Phần đầu ---------- */
    var loaiBC = ky.loai === "nam" ? "Tổng kết" : (ky.lon ? "Sơ kết" : "Kết quả");
    B.push({ t: "header" });
    B.push({ t: "title", text: "BÁO CÁO" });
    B.push({ t: "subtitle", text: loaiBC + " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + ";" });
    B.push({ t: "subtitle", text: "phương hướng, nhiệm vụ " + ky.toi });
    B.push({ t: "rule" });

    var viecBC = "báo cáo " + (ky.loai === "nam" ? "tổng kết" : (ky.lon ? "sơ kết" : "kết quả")) +
      " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + ", phương hướng, nhiệm vụ " + ky.toi + " như sau:";
    var canCu = c.dong("mt_canCu").join("; ");
    if (canCu) {
      var cc = canCu; if (!/^(Thực hiện|Căn cứ|Triển khai|Theo)/i.test(cc)) cc = "Thực hiện " + lowFirst(cc);
      P(capFirst(cc) + ", Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + " " + viecBC);
    } else {
      P(c.pick([
        "Thực hiện chương trình công tác năm " + ky.nam + ", Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + " " + viecBC,
        "Căn cứ chương trình công tác năm " + ky.nam + " và kết quả triển khai nhiệm vụ, Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + " " + viecBC
      ]));
    }
    var th = c.doan("mt_tinhHinh");
    if (!th.length && !khongPhatSinh(data.mt_tinhHinh)) c.thieuPhan.push({ phan: "Tình hình chung (phần mở đầu)", k: "mt_tinhHinh" });
    th.forEach(function (b) { B.push({ t: b.t, text: b.text, k: "mt_tinhHinh", phan: "Tình hình chung" }); });
    var dn = opt && opt.denNgay;
    if (dn) { c.allowText(dn); P("(Số liệu tính đến ngày " + dn + ")."); }

    if (ky.lon) { B.push({ t: "part", text: "Phần thứ nhất" }); B.push({ t: "parttitle", text: "KẾT QUẢ THỰC HIỆN NHIỆM VỤ " + ky.ten.toUpperCase() }); }

    /* ---------- I. Chỉ đạo ---------- */
    sec(1, "Công tác chỉ đạo, hướng dẫn, triển khai", function () { dua(["mt_chiDao"], "MT", "công tác chỉ đạo, hướng dẫn, triển khai"); });

    /* ---------- II. Công tác Mặt trận ---------- */
    sec(1, "Kết quả công tác Mặt trận", function () {
      sec(2, "Công tác tuyên truyền, vận động, tập hợp Nhân dân, phát huy sức mạnh khối đại đoàn kết toàn dân tộc", function () { dua(["pt_tuyenTruyen"], "MT", "công tác tuyên truyền, vận động Nhân dân"); });
      sec(2, "Công tác giám sát, phản biện xã hội, thực hiện dân chủ, tham gia xây dựng Đảng, chính quyền", function () {
        sec(3, "Giám sát, phản biện xã hội, góp ý xây dựng Đảng, chính quyền", function () { dua(["gs_giamSat"], "MT", "giám sát, phản biện xã hội"); });
        sec(3, "Tiếp xúc cử tri, đối thoại với Nhân dân", function () { dua(["tx_cuTri"], "MT", "tiếp xúc cử tri, đối thoại với Nhân dân"); });
        sec(3, "Công tác dân tộc, tôn giáo, thực hiện dân chủ ở cơ sở", function () { dua(["dc_danToc"], "MT", "thực hiện dân chủ ở cơ sở"); });
        sec(3, "Hoạt động của Ban Thanh tra nhân dân, Ban Giám sát đầu tư của cộng đồng", function () { dua(["dc_thanhTra"], null, null); });
        sec(3, "Tiếp công dân, giải quyết đơn thư, hòa giải ở cơ sở", function () { dua(["dc_tiepDan"], "MT", "tiếp công dân, hòa giải ở cơ sở"); });
        sec(3, "Công tác dân vận, nắm tình hình Nhân dân", function () { dua(["dv_danVan"], "MT", "công tác dân vận"); });
      });
      sec(2, "Thực hiện các cuộc vận động, phong trào thi đua yêu nước", function () {
        sec(3, "Cuộc vận động “Toàn dân đoàn kết xây dựng nông thôn mới, đô thị văn minh”", function () { dua(["pt_nongThon"], "MT", "xây dựng nông thôn mới"); });
        sec(3, "Công tác an sinh xã hội, Quỹ “Vì người nghèo”", function () { dua(["as_anSinh", "mt_quy"], "MT", "công tác an sinh xã hội"); });
        sec(3, "Nhà Đại đoàn kết, mô hình sinh kế, công trình dân sinh", function () { dua(["as_nha"], "MT", "hỗ trợ nhà Đại đoàn kết, sinh kế"); });
        sec(3, "Các cuộc vận động, phong trào thi đua khác", function () { dua(["pt_vanDong"], "MT", "các cuộc vận động, phong trào thi đua"); });
      });
      sec(2, "Xây dựng khu dân cư đoàn kết, an toàn, ấm no, hạnh phúc", function () { dua(["pt_khuDanCu"], "MT", "xây dựng khu dân cư đoàn kết"); });
      sec(2, "Đối ngoại nhân dân, quốc phòng - an ninh", function () { dua(["dn_doiNgoai"], "MT", null); });
      sec(2, "Công tác tổ chức, cán bộ, kiểm tra, thi đua - khen thưởng", function () { dua(["mt_toChuc"], "MT", null); });
      sec(2, "Chuyển đổi số, thông tin trên không gian mạng", function () { dua(["mt_cds"], "MT", "chuyển đổi số"); });
    });

    /* ---------- III. Các tổ chức chính trị - xã hội ---------- */
    sec(1, "Kết quả hoạt động của các tổ chức chính trị - xã hội", function () {
      sec(2, "Hội Nông dân", function () { dua(["nd_tuyenTruyen", "nd_toChuc", "nd_sxkd", "nd_von", "nd_anSinh"], "ND", "hoạt động của Hội Nông dân"); });
      sec(2, "Hội Liên hiệp Phụ nữ", function () { dua(["pn_tuyenTruyen", "pn_toChuc", "pn_chamLo", "pn_kinhTe", "pn_giaDinh"], "PN", "hoạt động của Hội Liên hiệp Phụ nữ"); });
      sec(2, "Đoàn TNCS Hồ Chí Minh", function () { dua(["dt_tuyenTruyen", "dt_toChuc", "dt_tinhNguyen", "dt_khoiNghiep", "dt_vanHoa"], "DT", "hoạt động của Đoàn Thanh niên"); });
      sec(2, "Hội Cựu chiến binh", function () { dua(["ccb_tuyenTruyen", "ccb_toChuc", "ccb_anNinh", "ccb_kinhTe", "ccb_anSinh"], "CCB", "hoạt động của Hội Cựu chiến binh"); });
      sec(2, "Hoạt động của các hội quần chúng", function () {
        sec(3, "Hội Người cao tuổi", function () { dua(["nct_hoatDong"], "NCT", null); });
        sec(3, "Hội Chữ thập đỏ", function () { dua(["ctd_hoatDong"], "CTD", null); });
      });
    });

    /* ---------- IV. Đánh giá chung ---------- */
    sec(1, "Đánh giá chung", function () {
      if (ky.lon) sec(2, "Kết quả thực hiện các chỉ tiêu nghị quyết", function () { dua(["mt_chiTieu"], null, null); });
      sec(2, "Ưu điểm", function () {
        if (dua(["mt_uuDiem"], null, null)) return;
        var lv = c.linhVuc.slice(0, 5);
        if (!lv.length) return;
        P(c.pick([
          "Công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + " được triển khai đồng bộ, bám sát chương trình công tác; nổi bật là " + andJoin(lv) + ".",
          "Mặt trận và các tổ chức chính trị - xã hội xã đã chủ động triển khai các nhiệm vụ " + ky.ten + " theo chương trình công tác, có nhiều kết quả ở " + andJoin(lv) + ".",
          "Các nhiệm vụ " + ky.ten + " của Mặt trận và các tổ chức chính trị - xã hội được thực hiện đúng kế hoạch, trong đó có nhiều kết quả về " + andJoin(lv) + "."
        ]) + " " + c.pick([
          "Vai trò của Mặt trận và các tổ chức chính trị - xã hội trong tập hợp, đoàn kết Nhân dân tiếp tục được phát huy.",
          "Mối quan hệ phối hợp giữa Mặt trận với các tổ chức chính trị - xã hội tiếp tục được duy trì chặt chẽ."
        ]));
      });
      sec(2, "Hạn chế", function () {
        if (dua(["mt_hanChe"], null, null)) return;
        P(c.pick(["Một số mặt công tác cần tiếp tục được quan tâm, nâng chất trong thời gian tới.", "Một số nội dung công tác chưa đạt hiệu quả như mong muốn, cần tiếp tục khắc phục trong thời gian tới."]));
      });
      sec(2, "Nguyên nhân", function () { dua(["mt_nguyenNhan"], null, null); });
      if (ky.lon) sec(2, "Bài học kinh nghiệm", function () { dua(["mt_baiHoc"], null, null); });
    });

    /* ---------- Phương hướng, nhiệm vụ ---------- */
    if (ky.lon) { cntH1 = 0; B.push({ t: "part", text: "Phần thứ hai" }); B.push({ t: "parttitle", text: "PHƯƠNG HƯỚNG, NHIỆM VỤ " + ky.toi.toUpperCase() }); }
    var thg = ky.thangToi;
    function coT(m) { return thg.indexOf(m) >= 0; }
    sec(1, ky.lon ? "Nhiệm vụ trọng tâm" : "Phương hướng, nhiệm vụ " + ky.toi, function () {
      function ds(title, key, mau, danhSo) {
        sec(2, title, function () {
          var l = c.dong(key), cuaDV = !!l.length;
          if (!l.length) l = mau.map(function (x) { return c.K(x); });
          l.forEach(function (s, i) {
            var b = danhSo ? { t: "p", text: "(" + (i + 1) + ") " + capFirst(s) + "." } : { t: "bullet", text: "- " + capFirst(s) + (i === l.length - 1 ? "." : ";") };
            if (cuaDV) { b.k = key; b.phan = title; }
            B.push(b);
          });
        });
      }
      var mt = [
        "Tiếp tục tuyên truyền, vận động Nhân dân thực hiện chủ trương, đường lối của Đảng, chính sách, pháp luật của Nhà nước và nhiệm vụ chính trị của địa phương; nắm chắc tình hình Nhân dân, kịp thời phản ánh ý kiến, kiến nghị của cử tri và Nhân dân",
        "Thực hiện tốt công tác giám sát, phản biện xã hội; phối hợp tổ chức tiếp xúc cử tri, đối thoại với Nhân dân; theo dõi, đôn đốc việc giải quyết kiến nghị sau giám sát và kiến nghị của cử tri",
        "Đẩy mạnh Cuộc vận động “Toàn dân đoàn kết xây dựng nông thôn mới, đô thị văn minh”, công tác an sinh xã hội, vận động Quỹ “Vì người nghèo”, hỗ trợ nhà Đại đoàn kết và mô hình sinh kế"
      ];
      if (coT(1) || coT(2)) mt.push("Vận động chăm lo Tết Nguyên đán cho hộ nghèo, cận nghèo, gia đình chính sách, hộ có hoàn cảnh khó khăn, bảo đảm mọi người, mọi nhà đều vui Xuân, đón Tết");
      if (coT(11)) mt.push("Chỉ đạo 100% khu dân cư tổ chức Ngày hội Đại đoàn kết toàn dân tộc gắn với kỷ niệm Ngày truyền thống Mặt trận Tổ quốc Việt Nam (18/11)");
      if (coT(6) && !coT(12)) mt.push("Tổ chức sơ kết công tác Mặt trận 6 tháng đầu năm");
      if (coT(12)) mt.push("Tổ chức tổng kết công tác Mặt trận năm, xây dựng chương trình phối hợp và thống nhất hành động năm tiếp theo");
      mt.push("Củng cố, nâng cao chất lượng hoạt động của Ban Công tác Mặt trận, Ban Thanh tra nhân dân, Ban Giám sát đầu tư của cộng đồng; đẩy mạnh chuyển đổi số, duy trì fanpage và nền tảng “Mặt trận số”");
      ds("Ủy ban MTTQ Việt Nam xã", "mt_nhiemVu", mt, true);
      var nd = ["Tuyên truyền, vận động hội viên, nông dân thực hiện chủ trương của Đảng, chính sách, pháp luật của Nhà nước; nâng chất lượng sinh hoạt chi, tổ hội và phát triển hội viên", "đẩy mạnh phong trào nông dân thi đua sản xuất, kinh doanh giỏi, đoàn kết giúp nhau làm giàu và giảm nghèo bền vững; hướng dẫn phát triển kinh tế tập thể, liên kết tiêu thụ nông sản", "quản lý, sử dụng hiệu quả Quỹ Hỗ trợ nông dân và nguồn vốn ủy thác", "thực hiện tốt nhiệm vụ dân chủ, giám sát, phản biện xã hội, tiếp xúc cử tri, dân vận được Mặt trận phân công"];
      if (coT(10)) nd.push("tổ chức các hoạt động kỷ niệm Ngày thành lập Hội Nông dân Việt Nam (14/10)");
      ds("Hội Nông dân", "nd_nhiemVu", nd);
      var pn = ["Tuyên truyền, vận động hội viên, phụ nữ thực hiện tốt các phong trào thi đua, Cuộc vận động “Xây dựng gia đình 5 không, 3 sạch, 3 an”; củng cố chi, tổ hội, phát triển hội viên", "hỗ trợ phụ nữ phát triển kinh tế, khởi nghiệp, quản lý tốt nguồn vốn ủy thác; tuyên truyền bình đẳng giới, phòng, chống bạo lực gia đình", "thực hiện tốt công tác dân tộc, tôn giáo, dân chủ ở cơ sở, tiếp công dân, hòa giải ở cơ sở theo phân công của Mặt trận; hướng dẫn Hội Người cao tuổi hoạt động nền nếp"];
      if (coT(3)) pn.push("tổ chức các hoạt động kỷ niệm Ngày Quốc tế Phụ nữ (08/3)");
      if (coT(10)) pn.push("tổ chức các hoạt động kỷ niệm Ngày thành lập Hội Liên hiệp Phụ nữ Việt Nam (20/10)");
      ds("Hội Liên hiệp Phụ nữ", "pn_nhiemVu", pn);
      var dt = ["Tăng cường giáo dục chính trị, tư tưởng, đạo đức, lối sống cho đoàn viên, thanh thiếu nhi; nâng chất lượng sinh hoạt chi đoàn, phát triển đoàn viên, giới thiệu đoàn viên ưu tú cho Đảng", "tổ chức các hoạt động tình nguyện, hỗ trợ thanh niên khởi nghiệp, lập nghiệp; đẩy mạnh phong trào “Bình dân học vụ số”", "tham mưu triển khai các cuộc vận động, phong trào thi đua, xây dựng khu dân cư đoàn kết, an toàn, ấm no, hạnh phúc theo phân công của Mặt trận"];
      if (coT(3)) dt.push("tổ chức Tháng Thanh niên, kỷ niệm Ngày thành lập Đoàn TNCS Hồ Chí Minh (26/3)");
      if (coT(6) || coT(7)) dt.push("triển khai Chiến dịch thanh niên tình nguyện hè");
      ds("Đoàn TNCS Hồ Chí Minh", "dt_nhiemVu", dt);
      var ccb = ["Giáo dục chính trị, tư tưởng, giữ gìn và phát huy bản chất “Bộ đội Cụ Hồ”; tham gia bảo vệ nền tảng tư tưởng của Đảng, giữ gìn an ninh trật tự, hòa giải ở cơ sở", "giúp nhau phát triển kinh tế, giảm nghèo; quản lý tốt nguồn vốn ủy thác, giảm nợ quá hạn; phát triển hội viên", "tham mưu thực hiện công tác an sinh xã hội, Quỹ “Vì người nghèo”, nhà Đại đoàn kết, đối ngoại nhân dân, quốc phòng - an ninh theo phân công của Mặt trận; hướng dẫn Hội Chữ thập đỏ hoạt động nền nếp"];
      if (coT(7)) ccb.push("tham gia các hoạt động đền ơn đáp nghĩa nhân kỷ niệm Ngày Thương binh - Liệt sĩ (27/7)");
      if (coT(12)) ccb.push("tổ chức kỷ niệm Ngày truyền thống Hội Cựu chiến binh Việt Nam (06/12) và Ngày thành lập Quân đội nhân dân Việt Nam (22/12)");
      ds("Hội Cựu chiến binh", "ccb_nhiemVu", ccb);
    });

    /* ---------- Kiến nghị ---------- */
    sec(1, "Kiến nghị, đề xuất", function () { dua(["mt_kienNghi"], null, null); });

    var tenBC = ky.loai === "nam" ? "báo cáo tổng kết" : (ky.lon ? "báo cáo sơ kết" : "báo cáo kết quả");
    P(c.pick([
      "Trên đây là " + tenBC + " công tác Mặt trận và hoạt động của các tổ chức chính trị - xã hội " + ky.ten + ", phương hướng, nhiệm vụ " + ky.toi + " của Ban Thường trực Ủy ban MTTQ Việt Nam xã " + xa + "./.",
      "Trên đây là " + tenBC + " " + ky.ten + " và phương hướng, nhiệm vụ " + ky.toi + " của Mặt trận và các tổ chức chính trị - xã hội xã " + xa + "./."
    ]));
    B.push({ t: "sign" });
    return { blocks: B, ctx: c, ky: ky };
  }

  /* ================= TỰ KIỂM TRA, ĐỐI CHIẾU ================= */
  function kiemTra(blocks, data, ctx) {
    var issues = [], allowed = ctx.allowed, gap = {};
    blocks.forEach(function (b, i) {
      if (!b || !b.text) return;
      bocTach(b.text).forEach(function (n) {
        if (n.kyHieu) return;
        var key = String(Math.round(n.v * 1e6) / 1e6);
        if (!allowed[key]) issues.push({ muc: "loi", loai: "Số liệu không có nguồn", msg: "Số \"" + n.tok + "\" không có trong nội dung các đơn vị đã viết.", block: i });
        if (/^\d+\.\d{1,2}$/.test(n.tok)) issues.push({ muc: "canh_bao", loai: "Cách viết số", msg: "Số \"" + n.tok + "\" dùng dấu chấm thập phân; văn bản tiếng Việt dùng dấu phẩy.", block: i });
      });
      if (b.text.indexOf("…") >= 0) issues.push({ muc: "loi", loai: "Chỗ trống chưa điền", msg: "Đoạn văn còn dấu \"…\" chưa điền.", block: i, fix: true });
      if (b.t === "p" || b.t === "bullet") {
        LOI_TRINH_BAY.forEach(function (r) {
          var m = b.text.match(r.re);
          if (m && (!r.only || m.some(function (x) { return r.only.test(x); }))) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: r.msg + " (" + m.length + " chỗ)", block: i, fix: true });
        });
        if (!/[.:;]$|\.\/\.$/.test(b.text.trim())) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: "Đoạn chưa kết thúc bằng dấu câu", block: i, fix: true });
        if (/^[a-zđàáảãạâầấẩẫậăằắẳẵặèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/.test(b.text.replace(/^- /, ""))) issues.push({ muc: "trinh_bay", loai: "Trình bày", msg: "Đầu đoạn chưa viết hoa", block: i, fix: true });
        if (b.text.length > 1400) issues.push({ muc: "goi_y", loai: "Văn phong", msg: "Đoạn văn dài (" + b.text.length + " ký tự), có thể tách đoạn cho dễ đọc", block: i });
        if (b.text.length > 60) { var g = b.text.replace(/^- /, "").toLowerCase(); if (gap[g] !== undefined) issues.push({ muc: "canh_bao", loai: "Trùng lặp", msg: "Đoạn văn này trùng với một đoạn ở phần trước (có thể đơn vị chép cùng nội dung vào hai mục).", block: i }); else gap[g] = i; }
      }
    });
    /* Đối chiếu ngược: mọi mục đơn vị đã viết phải có trong báo cáo */
    Object.keys(data || {}).forEach(function (k) {
      var f = FIELD_INDEX[k]; if (!f || !ctx.co(k)) return;
      if (!ctx.used[k]) issues.push({ muc: "canh_bao", loai: "Bỏ sót nội dung", msg: "Mục \"" + f.t + "\" (" + tenToChuc(f.org) + ") đã viết nhưng chưa đưa vào báo cáo.", key: k });
      if (ctx.bo && ctx.bo[k]) issues.push({ muc: "canh_bao", loai: "Chỗ trống chưa điền", msg: "Mục \"" + f.t + "\" (" + tenToChuc(f.org) + ") còn " + ctx.bo[k] + " vế câu có dấu \"…\" chưa điền; robot đã bỏ các vế đó khỏi báo cáo. Đề nghị đơn vị điền số liệu nếu có.", key: k });
    });
    /* Nội dung chưa đủ ý đã đưa vào báo cáo: đánh dấu đúng đoạn văn */
    var cache = {}, daBao = {};
    function dgK(k) { return cache[k] || (cache[k] = danhGiaMuc(k, (data || {})[k], ctx.cfg, ctx.ky)); }
    blocks.forEach(function (b, i) {
      if (!b || !b.k || daBao[b.k] || !FIELD_INDEX[b.k]) return;
      var r = dgK(b.k); if (r.trangThai !== "chua_dat") return;
      daBao[b.k] = true;
      var ly = r.thieu.map(function (t) { return "thiếu " + lowFirst(t); }).concat(r.canh.filter(function (x) { return x.muc === "canh_bao"; }).map(function (x) { return x.msg; }));
      issues.push({ muc: "canh_bao", loai: "Nội dung chưa đủ ý", msg: "Phần “" + (b.phan || r.t) + "” – " + tenToChuc(r.org) + " (mục “" + r.t + "”): " + ly.join("; ") + ".", block: i, key: b.k, chuaDu: ly.join("; ") });
    });
    /* Phần báo cáo còn trống vì đơn vị chưa viết; tổ chức chưa gửi gì thì gộp một dòng */
    var coGui = {};
    Object.keys(data || {}).forEach(function (k) { var f = FIELD_INDEX[k]; if (f && chuoi(data[k]).trim()) coGui[f.org] = true; });
    var chuaGui = {};
    (ctx.thieuPhan || []).forEach(function (x) {
      var f = FIELD_INDEX[x.k];
      if (!coGui[f.org]) { (chuaGui[f.org] = chuaGui[f.org] || []).push(x); return; }
      issues.push({ muc: "canh_bao", loai: "Báo cáo thiếu phần", msg: "Phần “" + x.phan.split(" › ").pop() + "” chưa có nội dung: " + tenToChuc(f.org) + " chưa viết mục “" + f.t + "”.", key: x.k, thieuPhan: true });
    });
    Object.keys(chuaGui).forEach(function (o) {
      issues.push({ muc: "canh_bao", loai: "Báo cáo thiếu phần", msg: tenToChuc(o) + " chưa gửi nội dung, báo cáo còn thiếu " + chuaGui[o].length + " phần: " + chuaGui[o].map(function (x) { return "“" + x.phan.split(" › ").pop() + "”"; }).join(", ") + ".", key: chuaGui[o][0].k, thieuPhan: true, org: o });
    });
    var co = function (re) { return blocks.some(function (b) { return b && b.text && re.test(b.text); }); };
    if (!co(/^I\. /)) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Thiếu mục I của báo cáo." });
    if (!co(/ĐÁNH GIÁ CHUNG/)) issues.push({ muc: "canh_bao", loai: "Cấu trúc", msg: "Thiếu phần Đánh giá chung." });
    if (!co(/PHƯƠNG HƯỚNG|NHIỆM VỤ TRỌNG TÂM/)) issues.push({ muc: "canh_bao", loai: "Cấu trúc", msg: "Thiếu phần phương hướng, nhiệm vụ." });
    if (!co(/\.\/\.$/)) issues.push({ muc: "trinh_bay", loai: "Thể thức", msg: "Thiếu ký hiệu kết thúc văn bản \"./.\"" });
    var la = 0, so = 0;
    blocks.forEach(function (b) {
      if (!b) return;
      if (b.t === "part") { la = 0; so = 0; }
      if (b.t === "h1") { la++; so = 0; if (b.text.indexOf(LA_MA[la] + ". ") !== 0) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Số thứ tự đề mục lớn chưa liên tục: \"" + b.text.slice(0, 30) + "\"" }); }
      if (b.t === "h2") { so++; if (b.text.indexOf(so + ". ") !== 0) issues.push({ muc: "loi", loai: "Cấu trúc", msg: "Số thứ tự đề mục chưa liên tục: \"" + b.text.slice(0, 30) + "\"" }); }
    });
    return issues;
  }
  function tuSua(blocks) {
    var n = 0;
    blocks.forEach(function (b) {
      if (b && b.text && /^h[1-4]$/.test(b.t) && /"/.test(b.text)) { b.text = b.text.replace(/"([^"]*)"/g, "“$1”"); n++; return; }
      if (!b || !b.text || (b.t !== "p" && b.t !== "bullet")) return;
      var t = b.text, o = t, gach = t.indexOf("- ") === 0;
      if (t.indexOf("…") >= 0) t = boCho(t);
      LOI_TRINH_BAY.forEach(function (r) {
        if (r.only) t = t.replace(r.re, function (m, w) { return r.only.test(m) ? w : m; });
        else t = t.replace(r.re, r.to);
      });
      t = t.trim();
      var body = capFirst(t.replace(/^- /, ""));
      t = (gach ? "- " : "") + body;
      if (!/[.:;]$|\.\/\.$/.test(t)) t += ".";
      if (t !== o) { b.text = t; n++; }
    });
    return n;
  }

  /* ================= ROBOT TỰ ĐÁNH GIÁ NỘI DUNG ĐƠN VỊ VIẾT ================= */
  function tenToChuc(id) { for (var i = 0; i < SCHEMA.length; i++) if (SCHEMA[i].id === id) return SCHEMA[i].ngan; return id; }
  function chuoi(x) { return x == null ? "" : (Array.isArray(x) ? x.join("\n") : String(x)); }
  var RE_KPS = /^(trong (kỳ|tháng|quý|năm|6 tháng|9 tháng)( [0-9ivx]+)?( năm \d+)?( này| báo cáo| qua)?[,:]?\s*)?(hiện |đơn vị |hội |đoàn |mặt trận )?(không|chưa) (phát sinh|có|tổ chức|thực hiện|triển khai|diễn ra)/;
  /* đơn vị ghi rõ "Trong kỳ không phát sinh" */
  function khongPhatSinh(x) {
    var t = chuoi(x).replace(/\s+/g, " ").trim().toLowerCase().replace(/[.;!]+$/, "");
    return !!t && t.length <= 120 && t.indexOf("…") < 0 && RE_KPS.test(t);
  }
  function hoa(w) { var c = w.charAt(0); return c !== c.toLowerCase() && c === c.toUpperCase(); }
  var DV_LOGIC = "cuộc|lượt|hộ|hội viên|đoàn viên|người|phần quà|phần|suất|căn|đơn|vụ|ý kiến|kiến nghị|mô hình|chi hội|công trình|triệu đồng|tỷ đồng";
  var RE_SO_DV = new RegExp("(\\d[\\d.,]*)\\s*(" + DV_LOGIC + ")(?![a-zà-ỹđ])", "g");
  /* kiểm tra số liệu mâu thuẫn ngay trong đoạn văn */
  function kiemLogic(sach, cfg) {
    var t = sach.toLowerCase(), ra = [], soAp = Number((cfg || {}).soAp) || 9, m;
    /* "A đơn vị ... (trong đó B đơn vị)": so B với số A gần nhất cùng đơn vị đứng trước */
    var vt = t.indexOf("trong đó");
    while (vt >= 0) {
      var sau = t.slice(vt + 8, vt + 70).split(/[;.)]/)[0], truoc = t.slice(Math.max(0, vt - 200), vt);
      var cham = truoc.search(/\.\s[^.]*$/); if (cham >= 0) truoc = truoc.slice(cham + 1);
      RE_SO_DV.lastIndex = 0; var mb = RE_SO_DV.exec(sau);
      if (mb) {
        var ma = null, x; RE_SO_DV.lastIndex = 0;
        while ((x = RE_SO_DV.exec(truoc))) if (x[2] === mb[2]) ma = x;
        if (ma && parseVN(mb[1]) > parseVN(ma[1])) ra.push("số “trong đó” (" + mb[1] + " " + mb[2] + ") lớn hơn tổng số (" + ma[1] + " " + ma[2] + ")");
      }
      vt = t.indexOf("trong đó", vt + 8);
    }
    var reCL = /(\d[\d.,]*)\s*cuộc(?![a-zà-ỹđ])([^.;]{0,120}?)(\d[\d.,]*)\s*lượt/g;
    while ((m = reCL.exec(t))) { var c = parseVN(m[1]), l = parseVN(m[3]); if (l < c) ra.push("số lượt tham dự (" + m[3] + ") ít hơn số cuộc (" + m[1] + "), cần xem lại"); }
    var rePT = /(\d[\d.,]*)\s*%/g;
    while ((m = rePT.exec(t))) { if (parseVN(m[1]) > 100) ra.push("tỷ lệ " + m[1] + "% vượt quá 100%"); }
    var reTS = /(\d+)\s*\/\s*(\d+)\s*(ấp|khu dân cư|hội viên|đại biểu|chi hội|tổ chức|người|hộ|căn|chỉ tiêu)(?![a-zà-ỹđ])/g;
    while ((m = reTS.exec(t))) { if (Number(m[1]) > Number(m[2])) ra.push("tỷ lệ " + m[1] + "/" + m[2] + " " + m[3] + " có tử số lớn hơn mẫu số"); }
    var reAp = /(\d+)\s*(ấp|khu dân cư)(?![a-zà-ỹđ])/g;
    while ((m = reAp.exec(t))) {
      var truoc = t.slice(Math.max(0, m.index - 40), m.index);
      if (/\/\s*$/.test(truoc) || /sắp xếp|sáp nhập|trước đây|từ\s*$/.test(truoc)) continue;
      if (Number(m[1]) > soAp) ra.push("số ấp (" + m[1] + ") lớn hơn tổng số ấp của xã (" + soAp + ")");
    }
    return ra;
  }
  /* phát hiện thông tin cá nhân không được ghi vào báo cáo */
  function kiemRiengTu(sach) {
    var ra = [], m;
    if (/(^|[^\d])0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}(?!\d)/.test(sach)) ra.push("có số điện thoại; không ghi số điện thoại cá nhân vào báo cáo");
    if (/(^|[^\d.,\/])\d{9,12}(?![\d.,\/])/.test(sach)) ra.push("có dãy số giống số định danh (căn cước); không ghi vào báo cáo");
    var tu = sach.replace(/[,.;:()“”"]/g, " ").split(/\s+/), ten = [];
    for (var i = 0; i + 2 < tu.length; i++) {
      if (!/^(hộ|ông|bà|anh|chị|cháu|em|cụ)$/i.test(tu[i]) && !(/^gia$/i.test(tu[i]) && /^đình$/i.test(tu[i + 1]))) continue;
      var j = /^gia$/i.test(tu[i]) ? i + 2 : i + 1;
      if (/^(ông|bà|anh|chị|cháu|em|cụ)$/i.test(tu[j])) j++;
      var w1 = tu[j] || "", w2 = tu[j + 1] || "";
      if (hoa(w1) && hoa(w2) && !/^(Hội|Mặt|Ủy|Ban|Đoàn|Chi|Nhà|Quỹ|Ngân|Công|Trường|Bệnh|Tập|MTTQ|UBND|HĐND|Nghị|Chủ|Phó|Bí|Đảng|Nhân)$/.test(w1)) { var hoTen = w1 + " " + w2 + (hoa(tu[j + 2] || "") ? " " + tu[j + 2] : ""); if (ten.indexOf(hoTen) < 0) ten.push(hoTen); }
    }
    if (ten.length) ra.push("có thể có họ tên người (" + ten.slice(0, 2).join(", ") + "); nếu là người dân, hộ nghèo, cận nghèo thì không ghi họ tên");
    return ra;
  }
  /* đánh giá một mục: dat | chua_dat | chua_viet | khong_ps | bo_qua */
  function danhGiaMuc(k, x, cfg, kyIn) {
    var f = FIELD_INDEX[k], ky = kyIn ? kyInfo(kyIn) : null;
    var r = { k: k, t: f.t, org: f.org, trangThai: "", co: [], thieu: [], canh: [] };
    if (f.L && !(ky && ky.lon)) { r.trangThai = "bo_qua"; return r; }
    var s = chuoi(x), sach = s.replace(/…/g, " ").replace(/\s+/g, " ").trim();
    if (!s.trim()) { r.trangThai = f.can === 0 ? "bo_qua" : "chua_viet"; return r; }
    if (khongPhatSinh(s)) { r.trangThai = "khong_ps"; return r; }
    var thuong = sach.toLowerCase();
    var nCho = (s.match(/…/g) || []).length;
    if (nCho) r.canh.push({ muc: "canh_bao", msg: "còn " + nCho + " chỗ “…” chưa điền (điền số liệu hoặc xóa phần không có)" });
    if (!f.dong && f.can === 2 && sach.length < 40) r.thieu.push("Viết đủ ý (đoạn trả lời còn quá ngắn)");
    if (f.canSo && !/\d/.test(sach)) r.thieu.push("Số liệu cụ thể (số cuộc, số lượt, số tiền...)");
    (f.yc || []).forEach(function (y) { (y.re.test(thuong) ? r.co : r.thieu).push(y.t); });
    kiemLogic(sach, cfg).forEach(function (m) { r.canh.push({ muc: "canh_bao", msg: m }); });
    kiemRiengTu(sach).forEach(function (m) { r.canh.push({ muc: "canh_bao", msg: m }); });
    var chu = sach.replace(/[^A-Za-zÀ-ỹđĐ]/g, ""), hoaHet = chu.split("").filter(function (c) { return c !== c.toLowerCase(); }).length;
    if (chu.length > 30 && hoaHet / chu.length > 0.6) r.canh.push({ muc: "goi_y", msg: "đang viết hoa toàn bộ; nên viết thường, robot tự viết hoa đầu câu" });
    if (s.length > 3500) r.canh.push({ muc: "goi_y", msg: "đoạn văn rất dài (" + s.length + " ký tự), nên viết gọn các ý chính" });
    r.trangThai = (r.thieu.length || r.canh.some(function (c) { return c.muc === "canh_bao"; })) ? "chua_dat" : "dat";
    return r;
  }
  /* đánh giá toàn bộ nội dung của một tổ chức */
  function danhGiaToChuc(org, values, cfg, kyIn) {
    values = values || {};
    var ds = [];
    SCHEMA.forEach(function (g) { if (g.id === org) g.sections.forEach(function (s) { s.fields.forEach(function (f) { ds.push(danhGiaMuc(f.k, values[f.k], cfg, kyIn)); }); }); });
    var gap = {};
    ds.forEach(function (r) {
      var v = chuoi(values[r.k]).replace(/\s+/g, " ").trim().toLowerCase();
      if (v.length <= 60 || r.trangThai === "khong_ps" || r.trangThai === "bo_qua") return;
      if (gap[v]) { r.canh.push({ muc: "canh_bao", msg: "nội dung trùng với mục “" + gap[v] + "”" }); r.trangThai = "chua_dat"; }
      else gap[v] = r.t;
    });
    var dem = { dat: 0, chua_dat: 0, chua_viet: 0, khong_ps: 0, bo_qua: 0 };
    ds.forEach(function (r) { dem[r.trangThai]++; });
    return { org: org, ds: ds, dem: dem, tong: ds.length - dem.bo_qua, dat: dem.dat + dem.khong_ps,
      chuaVietBB: ds.filter(function (r) { return r.trangThai === "chua_viet" && FIELD_INDEX[r.k].can === 2; }).length };
  }
  /* danh sách cảnh báo dùng chung cho biểu, trang tổng hợp, robot và máy chủ */
  function quyTac(data, cfg, kyIn) {
    var out = [];
    data = data || {};
    SCHEMA.forEach(function (g) {
      var co = g.sections.some(function (s) { return s.fields.some(function (f) { return chuoi(data[f.k]).trim(); }); });
      if (!co) return;
      danhGiaToChuc(g.id, data, cfg, kyIn).ds.forEach(function (r) {
        var f = FIELD_INDEX[r.k];
        function add(muc, loai, msg) { out.push({ muc: muc, loai: loai, msg: msg, keys: [r.k], org: g.id, trangThai: r.trangThai }); }
        if (r.trangThai === "chua_viet") add(f.can === 2 ? "canh_bao" : "goi_y", "Chưa viết", "Mục “" + r.t + "” chưa viết." + (f.can === 2 ? " Nếu trong kỳ không có hoạt động, ghi “Trong kỳ không phát sinh”." : " Bỏ trống thì robot tự viết phần chung."));
        if (r.thieu.length) add("canh_bao", "Chưa đạt yêu cầu", "Mục “" + r.t + "” còn thiếu: " + r.thieu.join("; ") + ".");
        r.canh.forEach(function (c) { add(c.muc, c.muc === "goi_y" ? "Gợi ý" : "Chưa đạt yêu cầu", "Mục “" + r.t + "”: " + c.msg + "."); });
      });
    });
    return out;
  }

  /* ================= ROBOT ĐỌC FILE BÁO CÁO ĐƠN VỊ GỬI LÊN ================= */
  var RE_THE_THUC = /^(ủy ban|uỷ ban|ban thường trực|ban chấp hành|ban thường vụ|cộng hòa xã hội|cộng hoà xã hội|độc lập|số:|số \d|nơi nhận|tm\.|t\/m|kt\.|chủ tịch$|phó chủ tịch|bí thư$|phó bí thư|- lưu|lưu:|lưu vt|- như trên|đảng ủy|đảng bộ|mặt trận tổ quốc việt nam$|hội nông dân việt nam$|hội liên hiệp phụ nữ việt nam$|hội cựu chiến binh việt nam$|đoàn tncs|xã trường khánh$|báo cáo$|\*+$|-{3,}$|_{3,}$)/;
  var RE_NGAY = /, ngày \d{1,2} tháng \d{1,2} năm \d{4}$|^ngày \d{1,2} tháng \d{1,2} năm \d{4}$/;
  var RE_MO_DAU = /báo cáo (kết quả|tình hình|sơ kết|tổng kết|công tác)[^.]{0,250}(như sau|cụ thể)[ :.]*$/;
  var DAC_BIET = [[/hạn chế|tồn tại|khuyết điểm|yếu kém/, "mt_hanChe"], [/nguyên nhân/, "mt_nguyenNhan"], [/bài học/, "mt_baiHoc"], [/ưu điểm|đánh giá chung|đánh giá kết quả|nhận xét/, "mt_uuDiem"],
    [/kiến nghị|đề xuất|đề nghị/, "mt_kienNghi"], [/tình hình chung|đặc điểm tình hình|bối cảnh|tình hình kinh tế/, "mt_tinhHinh"]];
  var RE_SO_DAU = /^([IVXLC]+|\d{1,2}(\.\d{1,2})*|[a-zđ])[.)]\s+\S/i;
  function laTieuDeDong(t) {
    var s = t.trim(); if (!s || s.length > 150 || /[;,]$/.test(s)) return false;
    var chu = s.replace(/[^A-Za-zÀ-ỹđĐ]/g, ""), hoaN = chu.split("").filter(function (c) { return c !== c.toLowerCase(); }).length;
    if (chu.length > 6 && hoaN / chu.length > 0.7) return true;
    if ((RE_SO_DAU.test(s) || /^(phần|chương) (thứ|[ivx\d])/i.test(s)) && s.length <= 120 && !/\d/.test(s.replace(RE_SO_DAU, "x").replace(/^\S+/, ""))) return true;
    return /:$/.test(s) && s.length <= 100;
  }
  function diemMuc(f, tl) {
    if (!f || !f.khoa) return 0;
    f.khoa.lastIndex = 0; var n = 0, m;
    while ((m = f.khoa.exec(tl))) { n++; if (n >= 6) break; if (!m[0].length) f.khoa.lastIndex++; }
    return n;
  }
  /* doanVao: [{text, tieuDe}] lấy từ file Word, PDF hoặc văn bản dán vào */
  function phanTichBaoCao(org, doanVao, cfg, kyIn) {
    var g = null; SCHEMA.forEach(function (x) { if (x.id === org) g = x; }); if (!g) return null;
    var ky = kyIn ? kyInfo(kyIn) : null, dsMuc = [];
    g.sections.forEach(function (s) { s.fields.forEach(function (f) { if (!(f.L && !(ky && ky.lon))) dsMuc.push(f); }); });
    var kNV = org === "MT" ? "mt_nhiemVu" : org.toLowerCase() + "_nhiemVu", reNV = new RegExp(KW_NV);
    function coMuc(k) { return dsMuc.some(function (f) { return f.k === k; }); }
    var theoMuc = {}, doan = [], ctx = null, phaNV = false;
    function them(k, t) { (theoMuc[k] = theoMuc[k] || []).push(t); }
    function chonMuc(tl, tieuDe) {
      var best = null, b1 = 0;
      dsMuc.forEach(function (f) {
        if (f.k === kNV) return;
        var d = diemMuc(f, tl);
        if (!tieuDe) (f.yc || []).forEach(function (y) { if (y.re.test(tl)) d += 0.5; });
        if (d > b1) { b1 = d; best = f.k; }
      });
      return { k: best, d: b1 };
    }
    function giao(t) {
      var tl = t.toLowerCase(), k = null, lyDo = "";
      if (ctx === "_bo") lyDo = "thuộc phần đánh giá, hạn chế, kiến nghị (biểu của tổ chức không có mục này)";
      else if (phaNV) k = coMuc(kNV) ? kNV : null;
      else {
        var c = chonMuc(tl, false);
        if (ctx) {
          var dCtx = diemMuc(FIELD_INDEX[ctx], tl), dau = tl.slice(0, 60);
          k = ctx;
          if (c.k && c.k !== ctx) {
            /* chủ đề nằm ngay đầu câu (vd "Phối hợp giám sát 2 cuộc...") hoặc khác hẳn tiêu đề thì chuyển mục */
            if (diemMuc(FIELD_INDEX[c.k], dau) >= 1 && diemMuc(FIELD_INDEX[ctx], dau) === 0 && dCtx === 0) k = c.k;
            else if (c.d >= 3 && c.d >= 2 * dCtx + 2) k = c.k;
          }
        }
        else k = c.d >= 1 ? c.k : null;
        if (!k) lyDo = "không nhận ra thuộc mục nào";
      }
      if (k) them(k, t);
      doan.push({ text: t, loai: "noiDung", k: k, lyDo: lyDo });
    }
    (doanVao || []).forEach(function (x) {
      var t = String(x.text || "").replace(/\s+/g, " ").trim(); if (!t) return;
      var tl = t.toLowerCase();
      if (x.theThuc || t.length < 400 && /cộng h[oò]a xã hội chủ nghĩa|^nơi nhận/.test(tl)) { doan.push({ text: t, loai: "theThuc" }); return; }
      if (t.length < 100 && (RE_THE_THUC.test(tl) || RE_NGAY.test(tl)) || t.length < 200 && /^(kết quả|tình hình|sơ kết|tổng kết|báo cáo)\s.{0,140}(tháng|quý|năm)\s+[\divx]+[^.;]*$/i.test(tl) && doan.filter(function (d) { return d.loai !== "theThuc"; }).length === 0) { doan.push({ text: t, loai: "theThuc" }); return; }
      if (t.length < 700 && RE_MO_DAU.test(tl)) {
        var cc = t.match(/^((thực hiện|căn cứ|triển khai)[\s\S]*?),\s*(ban|ủy ban|uỷ ban|hội|đoàn|mặt trận|thường trực)/i);
        if (cc && coMuc("mt_canCu")) them("mt_canCu", cc[1]);
        doan.push({ text: t, loai: "moDau", k: cc && coMuc("mt_canCu") ? "mt_canCu" : null }); return;
      }
      var tieuDe = !!x.tieuDe || laTieuDeDong(t), than = null;
      var m = t.match(/^(([IVXLC]+|\d{1,2}(\.\d{1,2})*|[a-zđ])[.)]\s+[^:]{3,90}):\s+(.{15,})$/i);
      if (m) { tieuDe = true; than = m[4]; t = m[1]; tl = t.toLowerCase(); }
      if (!tieuDe) { giao(t); return; }
      var db = null; DAC_BIET.forEach(function (d) { if (!db && d[0].test(tl)) db = d[1]; });
      if (reNV.test(tl)) { phaNV = true; ctx = kNV; }
      else if (db) { phaNV = false; ctx = coMuc(db) ? db : "_bo"; }
      else if (!phaNV) { var c = chonMuc(tl, true); ctx = c.d >= 1 ? c.k : null; }
      doan.push({ text: t, loai: "tieuDe", k: ctx && ctx !== "_bo" ? ctx : null });
      if (than) giao(than);
    });
    var ketQua = {}; Object.keys(theoMuc).forEach(function (k) { ketQua[k] = theoMuc[k].join("\n"); });
    var toanVan = doan.map(function (d) { return d.text; }).join("\n");
    return { org: org, theoMuc: ketQua, doan: doan, dg: danhGiaToChuc(org, ketQua, cfg, kyIn),
      khongXep: doan.filter(function (d) { return d.loai === "noiDung" && !d.k; }), riengTu: kiemRiengTu(toanVan),
      soDoan: doan.filter(function (d) { return d.loai === "noiDung"; }).length };
  }
  /* tách văn bản thuần (dán vào, file .txt, PDF) thành các đoạn */
  function tachVanBan(text, ghep) {
    var dong = String(text || "").replace(/\r/g, "").split(/\n/), ra = [], dang = "";
    if (!ghep) { dong.forEach(function (l) { var t = l.trim(); if (t) ra.push({ text: t }); }); return ra; }
    function day() { if (dang.trim()) ra.push({ text: dang.trim() }); dang = ""; }
    dong.forEach(function (l) {
      var t = l.trim();
      if (!t) { day(); return; }
      var moi = RE_SO_DAU.test(t) || /^[-+•*–]\s/.test(t) || laTieuDeDong(t) || !dang || /[.:;!?]$/.test(dang.trim()) || RE_NGAY.test(dang.trim().toLowerCase()) || RE_THE_THUC.test(t.toLowerCase());
      if (moi) { day(); dang = t; if (laTieuDeDong(t)) day(); } else dang += " " + t;
    });
    day();
    return ra;
  }

  /* ================= GỘP NỘI DUNG CÁC THÁNG ================= */
  function congDon(dsThang) {
    /* dsThang: mảng {thang, values} đã sắp xếp tăng dần theo tháng */
    var gom = {}, out = {};
    dsThang.forEach(function (t) {
      Object.keys(t.values || {}).forEach(function (k) {
        var f = FIELD_INDEX[k], x = t.values[k]; if (!f || x == null) return;
        var s = Array.isArray(x) ? x.join("\n") : String(x); if (!s.trim()) return;
        (gom[k] = gom[k] || []).push({ thang: t.thang, s: s.trim() });
      });
    });
    Object.keys(gom).forEach(function (k) {
      var f = FIELD_INDEX[k], ds = gom[k];
      if (f.kieu === "cuoi" || ds.length === 1) { out[k] = ds[ds.length - 1].s; return; }
      if (f.dong) {
        var cu = [];
        ds.forEach(function (x) { x.s.split(/\n+/).forEach(function (l) { var a = l.trim(); if (a && cu.indexOf(a) < 0) cu.push(a); }); });
        out[k] = cu.join("\n"); return;
      }
      out[k] = ds.map(function (x) { return "Tháng " + (x.thang < 10 ? "0" : "") + x.thang + ": " + lowFirst(x.s.replace(/\s*\n\s*/g, " ")); }).join("\n");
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

  return {
    congDon: congDon, tachDoan: tachDoan, boCho: boCho, chuanSo: chuanSo,
    danhGiaMuc: danhGiaMuc, danhGiaToChuc: danhGiaToChuc, khongPhatSinh: khongPhatSinh, phanTichBaoCao: phanTichBaoCao, tachVanBan: tachVanBan,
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
      var tep = docTep_().filter(function (t) { var n = Number(t.kyKey.split("-").pop()); return n === nam || n === nam - 1; });
      return traVe_({ ok: true, ds: ra, tep: tep, cauHinh: { tenXa: c.TEN_XA, soAp: c.SO_AP, nguoiKy: c.NGUOI_KY, noiNhan: c.NOI_NHAN } });
    }
    return traVe_({ ok: false, loi: "Yêu cầu không hợp lệ." });
  } catch (err) { return traVe_({ ok: false, loi: String(err.message || err) }); }
}
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var b = JSON.parse(e.postData.contents);
    if (b.action === "guiTep") return nhanTep_(b, lock);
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
    var tt = { dat: 0, tong: 0, canSua: 0 };
    try { tt = tomTatDG_(ENGINE.danhGiaToChuc(b.org, sach, cfgDG_(), ban.ky)); } catch (e) { }
    nhatKy_("Nhận số liệu", TEN_TO_CHUC[b.org] + " - " + key + " - " + ban.nguoiNhap + " - robot đánh giá: đạt " + tt.dat + "/" + tt.tong + " mục" + (tt.canSua ? ", chưa đạt " + tt.canSua + " mục" : ""));
    return traVe_({ ok: true, capNhat: ban.capNhat, dat: tt.dat, tong: tt.tong, canSua: tt.canSua });
  } catch (err) { return traVe_({ ok: false, loi: String(err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (x) { } }
}
/* ---------- File báo cáo các đơn vị gửi kèm ---------- */
var DUOI_TEP = { docx: MIME_DOCX, pdf: "application/pdf", txt: "text/plain" };
function thuMucTep_() {
  var p = thuocTinh_(), id = p.getProperty("FOLDER_TEP_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var f = DriveApp.createFolder("ROBOT BÁO CÁO MTTQ - FILE CÁC ĐƠN VỊ GỬI");
  p.setProperty("FOLDER_TEP_ID", f.getId());
  return f;
}
function trangTep_() {
  var ss = bang_(), sh = ss.getSheetByName("FILE_GUI");
  if (!sh) { sh = ss.insertSheet("FILE_GUI"); var dau = ["Thời gian", "Kỳ", "Tổ chức", "Người gửi", "Tên file", "Đường dẫn", "Robot cảnh báo nội dung còn thiếu"]; sh.appendRow(dau); sh.setFrozenRows(1); sh.getRange(1, 1, 1, dau.length).setFontWeight("bold").setBackground("#fbeceb"); }
  return sh;
}
function nhanTep_(b, lock) {
  var c = cauHinh_();
  if (!TEN_TO_CHUC[b.org] || !dungMa_(c["MA_" + b.org], b.ma)) return traVe_({ ok: false, loi: "Mã nhập liệu không đúng." });
  if (!b.ky || ["thang", "quy", "6thang", "9thang", "nam"].indexOf(b.ky.loai) < 0) return traVe_({ ok: false, loi: "Kỳ báo cáo không hợp lệ." });
  var t = b.tep || {}, ten = String(t.ten || "").replace(/[\\/:*?"<>|]/g, " ").slice(0, 120), duoi = (ten.split(".").pop() || "").toLowerCase();
  if (!t.b64 || !DUOI_TEP[duoi]) return traVe_({ ok: false, loi: "Chỉ nhận file .docx, .pdf, .txt." });
  var bytes = Utilities.base64Decode(String(t.b64));
  if (bytes.length > 10 * 1024 * 1024) return traVe_({ ok: false, loi: "File quá lớn (tối đa 10 MB)." });
  var ky = { loai: b.ky.loai, so: Number(b.ky.so) || 0, nam: Number(b.ky.nam) }, key = kyKey_(ky), info = ENGINE.kyInfo(ky);
  var file = thuMucTep_().createFile(Utilities.newBlob(bytes, DUOI_TEP[duoi], info.ten.charAt(0).toUpperCase() + info.ten.slice(1).replace(/\//g, "-") + " - " + TEN_TO_CHUC[b.org] + " - " + ten));
  var tomTat = String(b.tomTat || "").slice(0, 3000);
  lock.waitLock(20000);
  trangTep_().appendRow([Utilities.formatDate(new Date(), TZ, "dd/MM/yyyy HH:mm:ss"), key, b.org, String(b.nguoiNhap || "").slice(0, 80), ten, file.getUrl(), tomTat]);
  nhatKy_("Nhận file báo cáo", TEN_TO_CHUC[b.org] + " - " + key + " - " + ten + (tomTat ? " - robot cảnh báo còn thiếu nội dung" : " - đủ nội dung"));
  return traVe_({ ok: true, url: file.getUrl() });
}
function docTep_() {
  var sh = bang_().getSheetByName("FILE_GUI"); if (!sh) return [];
  var v = sh.getDataRange().getValues(), ra = [];
  for (var i = 1; i < v.length; i++) if (v[i][1]) ra.push({ luc: String(v[i][0]), kyKey: String(v[i][1]), org: String(v[i][2]), nguoi: String(v[i][3]), ten: String(v[i][4]), url: String(v[i][5]), tomTat: String(v[i][6] || "") });
  return ra;
}

function locSoLieu_(org, v) {
  var out = {};
  Object.keys(v).forEach(function (k) {
    var f = FIELD_INDEX[k]; if (!f || f.org !== org) return;
    var x = v[k];
    if (f.type === "n" || f.type === "p") { var n = ENGINE.toNum(x); if (n !== null) out[k] = n; else if (typeof x === "string" && x.trim()) out[k] = x.slice(0, 30); }
    else if (f.type === "m") { if (Array.isArray(x)) out[k] = x.filter(function (o) { return f.opts.indexOf(o) >= 0; }); }
    else if (f.type === "list") { if (Array.isArray(x)) out[k] = x.slice(0, 40).map(function (r) { return { ten: String(r.ten || "").slice(0, 300), keHoach: String(r.keHoach || "").slice(0, 100), ketQua: String(r.ketQua || "").slice(0, 100), danhGia: String(r.danhGia || "").slice(0, 20) }; }); }
    else if (typeof x === "string") out[k] = x.slice(0, 4000);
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

/* ---------- Robot tự đánh giá nội dung các đơn vị ---------- */
function cfgDG_() { var c = cauHinh_(); return { tenXa: c.TEN_XA || "Trường Khánh", soAp: Number(c.SO_AP) || 9 }; }
function tomTatDG_(dg) {
  /* trả về { canSua: số mục, dong: ["Mục: thiếu ..."] } */
  var ds = dg.ds.filter(function (x) { return x.trangThai === "chua_dat" || (x.trangThai === "chua_viet" && FIELD_INDEX[x.k].can === 2); });
  return { canSua: ds.length, dat: dg.dat, tong: dg.tong, dong: ds.map(function (x) {
    return x.t + ": " + (x.trangThai === "chua_viet" ? "chưa viết" : x.thieu.map(function (t) { return "thiếu " + t.charAt(0).toLowerCase() + t.slice(1); }).concat(x.canh.filter(function (c) { return c.muc === "canh_bao"; }).map(function (c) { return c.msg; })).join("; "));
  }) };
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
  var danhGia = {}; Object.keys(sl.theoTC).forEach(function (o) { danhGia[o] = tomTatDG_(ENGINE.danhGiaToChuc(o, sl.theoTC[o], cfg, ky)); });
  var nhac = [];
  Object.keys(TEN_TO_CHUC).forEach(function (o) {
    if (!sl.theoTC[o]) { nhac.push("- " + TEN_TO_CHUC[o] + ": chưa gửi nội dung báo cáo " + info.ten + "."); return; }
    var d = danhGia[o]; if (!d.canSua) return;
    nhac.push("- " + TEN_TO_CHUC[o] + ":"); d.dong.forEach(function (l) { nhac.push("   + " + l + "."); });
  });
  var tinNhac = nhac.length ? "Kính gửi các đồng chí phụ trách MTTQ và các tổ chức chính trị - xã hội xã " + cfg.tenXa + ".\nĐể hoàn thiện báo cáo " + info.ten + ", robot tổng hợp đề nghị các đồng chí bổ sung, hoàn chỉnh các nội dung sau:\n" + nhac.join("\n") + "\nCác đồng chí mở biểu https://mttq-truongkhanh.github.io/baocao/, sửa các mục trên rồi bấm Gửi lại. Trân trọng!" : "";
  var i1 = ENGINE.kiemTra(r.blocks, data, r.ctx), sua = ENGINE.tuSua(r.blocks), i2 = ENGINE.kiemTra(r.blocks, data, r.ctx);
  var meta = { tenXa: cfg.tenXa, soVB: "", diaDanhNgay: cfg.tenXa + ", ngày " + ngayChot.ngayKy, nguoiKy: c.NGUOI_KY || "", kyThay: false, noiNhan: String(c.NOI_NHAN || "").split(/\n+/).filter(String) };
  var u8 = DOCX.build(r.blocks, meta), bytes = new Array(u8.length);
  for (var i = 0; i < u8.length; i++) bytes[i] = u8[i] > 127 ? u8[i] - 256 : u8[i];
  var ten = "Báo cáo MTTQ " + info.ten + " (robot viết " + Utilities.formatDate(new Date(), TZ, "dd-MM-yyyy") + ").docx";
  var blob = Utilities.newBlob(bytes, MIME_DOCX, ten);
  var file = DriveApp.getFolderById(thuocTinh_().getProperty("FOLDER_ID")).createFile(blob);
  var tepKy = docTep_().filter(function (t) { return t.kyKey === kyKey_(ky); });
  return { ok: true, ten: info.ten, file: file, blob: blob, i1: i1.length, sua: sua, i2: i2, thieu: thieu, nguon: sl.nguon, danhGia: danhGia, tinNhac: tinNhac, tep: tepKy };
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
    var canhBC = x.i2.filter(function (i) { return i.chuaDu || i.thieuPhan; }), khac = x.i2.filter(function (i) { return !i.chuaDu && !i.thieuPhan; });
    if (canhBC.length) {
      html += "<div style='background:#fff4e5;border:1px solid #f3d19e;border-radius:8px;padding:8px 12px;margin:8px 0'><p style='margin:4px 0;color:#7a4300'><b>⚠ Robot cảnh báo: nội dung chưa đủ để báo cáo hoàn chỉnh</b> (" +
        canhBC.filter(function (i) { return i.chuaDu; }).length + " đoạn chưa đủ ý, " + canhBC.filter(function (i) { return i.thieuPhan; }).length + " phần còn trống)</p><ul style='margin:4px 0'>" +
        canhBC.slice(0, 30).map(function (i) { return "<li>" + String(i.msg).replace(/</g, "&lt;") + "</li>"; }).join("") + "</ul></div>";
    }
    var dgO = Object.keys(x.danhGia || {});
    if (dgO.length) html += "<p><b>Robot đánh giá nội dung các đơn vị:</b> " + dgO.map(function (o) { var d = x.danhGia[o]; return TEN_TO_CHUC[o] + " " + (d.canSua ? "<span style='color:#b26a00'>chưa đạt " + d.canSua + " mục</span>" : "<span style='color:#2e7d32'>đạt</span>") + " (" + d.dat + "/" + d.tong + ")"; }).join("; ") + ".</p>";
    if (x.tep && x.tep.length) html += "<p><b>File báo cáo các đơn vị gửi kèm:</b></p><ul>" + x.tep.map(function (t) { return "<li>" + TEN_TO_CHUC[t.org] + ": <a href='" + t.url + "'>" + t.ten.replace(/</g, "&lt;") + "</a> (" + t.luc + ")" + (t.tomTat ? "<br><span style='color:#b26a00'>Robot cảnh báo file còn thiếu:</span><br>" + t.tomTat.replace(/</g, "&lt;").replace(/\n/g, "<br>") : " – <span style='color:#2e7d32'>robot đánh giá file đủ nội dung</span>") + "</li>"; }).join("") + "</ul>";
    if (x.tinNhac) html += "<p><b>Tin nhắn nhắc các đơn vị bổ sung</b> (anh sao chép, dán vào nhóm Zalo nếu cần):</p><pre style='white-space:pre-wrap;background:#f6f7f9;border:1px solid #ddd;border-radius:6px;padding:8px;font-family:Arial,sans-serif;font-size:13px'>" + x.tinNhac.replace(/</g, "&lt;") + "</pre>";
    if (khac.length) html += "<p><b>Điểm cần xem khác trong báo cáo:</b></p><ul>" + khac.slice(0, 20).map(function (i) { return "<li>" + (i.muc === "loi" ? "Lỗi" : i.muc === "canh_bao" ? "Cảnh báo" : "Gợi ý") + ": " + String(i.msg).replace(/</g, "&lt;") + "</li>"; }).join("") + "</ul>";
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
  var h = homNay_(), ky = { loai: "thang", so: h.thang, nam: h.nam }, key = kyKey_(ky), ban = {};
  docTatCa_().forEach(function (r) { if (r.kyKey === key) ban[r.org] = r.ban; });
  var thieu = Object.keys(TEN_TO_CHUC).filter(function (o) { return !ban[o]; });
  var c = cauHinh_(), to = String(c.EMAIL_NHAN || Session.getEffectiveUser().getEmail()), cfg = cfgDG_();
  var dong = [];
  dong.push(thieu.length ? "Đến sáng nay còn " + thieu.length + "/5 tổ chức chưa gửi số liệu tháng " + h.thang + "/" + h.nam + ": " + thieu.map(function (o) { return TEN_TO_CHUC[o]; }).join(", ") + "."
    : "Cả 5 tổ chức đã gửi số liệu tháng " + h.thang + "/" + h.nam + ".");
  var chuaDat = 0, dgDong = [];
  Object.keys(ban).forEach(function (o) {
    var d = tomTatDG_(ENGINE.danhGiaToChuc(o, ban[o].values || {}, cfg, ky));
    if (!d.canSua) { dgDong.push("- " + TEN_TO_CHUC[o] + ": đạt yêu cầu (" + d.dat + "/" + d.tong + " mục)."); return; }
    chuaDat++;
    dgDong.push("- " + TEN_TO_CHUC[o] + ": CHƯA ĐẠT " + d.canSua + " mục (đạt " + d.dat + "/" + d.tong + "):");
    d.dong.slice(0, 10).forEach(function (l) { dgDong.push("    + " + l); });
  });
  if (dgDong.length) { dong.push(""); dong.push("Robot đánh giá nội dung các tổ chức đã gửi:"); dong = dong.concat(dgDong); }
  dong.push("");
  dong.push((thieu.length || chuaDat) ? "Robot sẽ tự viết báo cáo vào sáng ngày 09; anh nhắc các đồng chí gửi đủ và sửa các mục chưa đạt trước ngày 09 (sửa xong bấm Gửi lại, bản sau thay bản trước)." : "Robot sẽ tự viết báo cáo vào sáng ngày 09.");
  var noi = dong.join("\n");
  MailApp.sendEmail({ to: to, subject: "[Robot báo cáo] Nhắc số liệu tháng " + h.thang + "/" + h.nam + (thieu.length ? " - còn " + thieu.length + " tổ chức chưa gửi" : "") + (chuaDat ? " - " + chuaDat + " tổ chức chưa đạt yêu cầu" : ""), body: noi, name: "Robot báo cáo MTTQ" });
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
