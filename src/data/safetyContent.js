/**
 * ALPINE LAB 3D — Safety Academy Content
 * Based on the FIS (International Ski and Snowboard Federation) 10 Rules of Conduct
 * and standard alpine safety guidelines.
 */

export const SAFETY_SECTIONS = {
  fisRules: [
    { num: '01', title: 'Tôn trọng người khác', desc: 'Luôn trượt theo cách không gây nguy hiểm hoặc cản trở những người xung quanh.' },
    { num: '02', title: 'Kiểm soát tốc độ & hướng đi', desc: 'Điều chỉnh tốc độ phù hợp với trình độ, tầm nhìn, điều kiện tuyết và mật độ người trên dốc.' },
    { num: '03', title: 'Ưu tiên người ở phía dưới dốc', desc: 'Người trượt từ trên cao xuống có trách nhiệm quan sát và chọn đường tránh người đang ở phía dưới.' },
    { num: '04', title: 'Vượt an toàn với khoảng cách rộng', desc: 'Có thể vượt trái hoặc phải nhưng luôn chừa khoảng trống đủ lớn cho mọi chuyển động bất ngờ của người bị vượt.' },
    { num: '05', title: 'Quan sát trước khi nhập làn & khởi hành', desc: 'Trước khi vào đường trượt hoặc bắt đầu trượt lại sau khi dừng, luôn nhìn lên phía trên dốc.' },
    { num: '06', title: 'Không dừng ở điểm mù / đoạn hẹp', desc: 'Tránh dừng lại giữa đường hẹp hoặc ngay dưới đỉnh gờ dốc khuất tầm nhìn. Nếu ngã, nhanh chóng di chuyển vào lề.' },
    { num: '07', title: 'Tuân thủ biển báo & ranh giới', desc: 'Tuyệt đối không trượt vào khu vực cấm (Closed / Avalanche Hazard) và tuân thủ phân cấp dốc Xanh lá → Xanh dương → Đen.' },
  ],
  preRunChecklist: [
    'Đội mũ bảo hiểm (Helmet) vừa vặn, cài quai chắc chắn và kính chống tia UV/lóa tuyết (Goggles).',
    'Kiểm tra khóa Binding sạch tuyết đóng băng trước khi gài giày; với Ski xác nhận đã chỉnh chỉ số DIN phù hợp.',
    'Kiểm tra dây an toàn (Leash) với Snowboard hoặc phanh ski (Ski Brakes) hoạt động bình thường.',
    'Khởi động kỹ cổ chân, đầu gối, hông và cổ tay 5–10 phút trước lượt trượt đầu tiên.',
  ],
  fallingSafely: [
    {
      title: 'Ngã an toàn với Ski',
      tips: 'Chủ động ngã nghiêng sang một bên hông/mông thay vì chống tay thẳng xuống tuyết. Giữ hai ván xuôi theo nhau, tránh để chéo ván gây vặn gối.',
    },
    {
      title: 'Ngã an toàn với Snowboard',
      tips: 'Khi ngã về phía trước: khuỵu gối và tiếp xúc bằng cẳng tay/khuỷu tay, nắm tay thành nắm đấm (tránh xòe bàn tay dễ gãy cổ tay). Khi ngã về sau: gập cằm vào ngực bảo vệ gáy, tiếp xúc bằng lưng trên và vai.',
    },
  ],
  disclaimer: 'Khuyến cáo quan trọng: ALPINE LAB 3D là công cụ mô phỏng và học tập nguyên lý chuyển động. Ứng dụng KHÔNG thay thế huấn luyện viên có chứng chỉ, lớp học thực tế trên tuyết hoặc các quy định an toàn tại khu trượt tuyết (Ski Resort).',
};
