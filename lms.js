/* lms.js — 대한스포츠문화교육협회 온라인 강의실(LMS) · 수료증 · 강의·영상 관리(관리자 데모)
 * 저장 위치: localStorage("dse.lms.lectures" / "dse.lms.progress" / "dse.lms.certs") — 정적 웹 미리보기(브라우저 저장)
 * · 과정별·차시별 강의 목록 + 유튜브 임베드 / 교재 슬라이드·음성 대체
 * · 차시 완료 체크 + 진도율(%) 자동 저장 + 이어보기 + 다음 강의
 * · 전 차시 이수 시 A4 수료증(성명·과정명·이수일·발급번호·발급기관) 발급 → window.print() PDF 저장
 * · 관리자(데모): 강의 추가·수정·삭제·순서 정렬 + 유튜브 링크 자동 임베드 ID 추출
 * · 시어터·외부 모니터 송출: script.js의 큰 화면 시어터(#theaterUrlForm)로 URL을 넘겨 실시간 송출
 */
(function () {
  "use strict";
  var I18N = window.DSE_I18N || null;
  var MEMBERS = window.DSE_MEMBERS || null;
  var K_LEC = "dse.lms.lectures", K_PROG = "dse.lms.progress", K_CERT = "dse.lms.certs", K_ADMIN = "dse.adminDemo";

  function $(s, r) { return (r || document).querySelector(s); }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { return I18N && I18N.lang ? I18N.lang : "ko"; }

  var D = {
    ko: {
      "lms.eyebrow": "ONLINE CLASSROOM",
      "lms.h2": "온라인 강의실",
      "lms.lead": "과정별·차시별 강의를 원하는 시간에 수강하고, 차시 완료 체크로 진도율이 자동 저장됩니다. 이어보기·다음 강의·교재 메모와 수료증 발급까지 한 곳에서 이용하세요.",
      "lms.koNote": "",
      "lms.total": "전체 진도율", "lms.resume": "이어보기", "lms.lessons": "차시 목록", "lms.course": "과정", "lms.lesson": "차시",
      "lms.instructor": "강사", "lms.duration": "재생 시간", "lms.mode.video": "유튜브 영상", "lms.mode.slide": "교재 슬라이드 + 음성",
      "lms.complete": "✓ 이 차시 완료", "lms.completed": "✓ 완료됨 (다시 보기)", "lms.next": "다음 강의 →",
      "lms.last": "마지막 차시입니다 — 수료증을 확인해 보세요.", "lms.cast": "🖥 큰 화면·외부 모니터로 송출",
      "lms.castNo": "영상 링크가 없는 차시는 교재 슬라이드로 학습합니다.",
      "lms.castOk": "큰 화면 시어터로 송출했습니다 — 「외부 모니터 송출창 열기」로 TV에 띄울 수 있습니다.",
      "lms.material": "📘 강의자료 · 교재 메모 열람", "lms.materialLink": "교재 링크 열기 ↗",
      "lms.saved": "진도는 이 브라우저(localStorage)에 자동 저장됩니다.", "lms.speak": "🔊 요약을 음성으로 듣기",
      "lms.fallback.kicker": "기본 안내 슬라이드 · 음성 대체", "lms.done": "차시 완료", "lms.pct": "진도율", "lms.lecturesN": "{n}차시",
      "lms.cert.h": "수료증 · 이수 확인증",
      "lms.cert.lead": "과정의 모든 차시를 완료하면 수료증을 발급할 수 있습니다. (정적 웹 미리보기 — 발급 기록은 이 브라우저에만 저장)",
      "lms.cert.course": "{name} 수료증", "lms.cert.all": "전체 과정 수료증 (온라인 강의실 전체 {n}차시)",
      "lms.cert.need": "남은 차시: {n}개 — 모두 완료하면 발급 버튼이 열립니다.", "lms.cert.issue": "🎓 수료증 발급",
      "lms.cert.view": "다시 보기", "lms.cert.close": "닫기", "lms.cert.print": "🖨 인쇄 / PDF 저장",
      "lms.cert.name": "성명 (수료증에 표시)", "lms.cert.namePh": "이름을 입력하세요", "lms.cert.submit": "수료증 만들기",
      "lms.cert.noName": "성명을 입력해 주세요.", "lms.cert.title": "수료증", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "위 사람은 대한스포츠문화교육협회 온라인 강의실의 <strong>{course}</strong>(전 {n}차시)을 모두 이수하였기에 이 증서를 수여합니다.",
      "lms.cert.f.name": "성명", "lms.cert.f.course": "과정명", "lms.cert.f.date": "이수일", "lms.cert.f.no": "발급번호", "lms.cert.f.issuer": "발급기관",
      "lms.cert.issuer": "대한스포츠문화교육협회 (고유번호 307-82-83738)",
      "lms.cert.disc": "※ 본 수료증은 대한스포츠문화교육협회가 자체 운영하는 온라인 강의실의 이수 사실을 확인하는 문서이며, 국가공인 자격증·등록 민간자격증 원본이 아닙니다. 등록 민간자격증은 민간자격정보서비스(pqi.or.kr) 등록정보를 기준으로 별도 검정 절차를 거쳐 발급됩니다. · 이 페이지는 정적 웹 미리보기이며 발급 기록은 이 브라우저(localStorage)에만 저장됩니다.",
      "lms.cert.printNote": "인쇄 창에서 프린터 대신 “PDF로 저장”을 선택하면 PDF 파일로 저장됩니다.",
      "lms.cert.issued": "수료증이 발급되었습니다 — {no}", "lms.cert.saved": "내가 발급받은 수료증",
      "lms.admin.open": "🎓 강의·영상 관리 (관리자)", "lms.admin.title": "강의·영상 관리 — 관리자(데모)",
      "lms.admin.lead": "과정 구분·차시 번호·강의 제목·강사명·유튜브 링크·재생 시간·강의 요약·교재 링크를 추가·수정·삭제하고 ↑↓로 순서를 바꿀 수 있습니다. 유튜브 링크는 자동으로 임베드 ID를 추출합니다.",
      "lms.admin.demo": "이 화면은 관리자(데모) 전용입니다. 정적 데모에는 서버 인증이 없어 「데모 관리자 모드」로 엽니다.",
      "lms.admin.demoBtn": "데모 관리자 모드로 열기", "lms.admin.add": "새 강의 추가", "lms.admin.edit": "수정", "lms.admin.del": "삭제",
      "lms.admin.save": "강의 저장", "lms.admin.reset": "새 강의로 초기화", "lms.admin.course": "과정 구분", "lms.admin.order": "차시 번호",
      "lms.admin.labelTitle": "강의 제목", "lms.admin.instructor": "강사명", "lms.admin.duration": "재생 시간 (예: 12분)",
      "lms.admin.url": "유튜브 링크 (자동 임베드 ID 추출 · 비우면 교재 슬라이드)", "lms.admin.ytOk": "임베드 ID 추출됨: {id}",
      "lms.admin.ytNo": "유튜브 링크를 인식하지 못했습니다.", "lms.admin.summary": "강의 요약", "lms.admin.material": "교재 메모",
      "lms.admin.materialUrl": "교재 링크 (선택)", "lms.admin.on": "큰 화면·송출 편성 ON", "lms.admin.needTitle": "강의 제목을 입력해 주세요.",
      "lms.admin.saved": "강의가 저장되었습니다.", "lms.admin.deleted": "강의를 삭제했습니다.", "lms.admin.empty": "등록된 강의가 없습니다.",
      "lms.admin.close": "닫기", "lms.admin.colOrder": "차시", "lms.admin.colTitle": "강의", "lms.admin.colUrl": "영상/교재", "lms.admin.colAct": "처리",
      "lms.admin.confirmDel": "이 강의를 삭제할까요?",
      "lms.course.c1": "파크골프 지도자 과정", "lms.course.c2": "시니어 건강운동·필라테스", "lms.course.c3": "명상·호흡 힐링", "lms.course.c4": "K-푸드 문화·발효"
    },
    en: {
      "lms.eyebrow": "ONLINE CLASSROOM", "lms.h2": "Online Classroom",
      "lms.lead": "Take courses lesson by lesson whenever you like — your progress is saved automatically. Resume playback, move to the next lesson, read lecture notes, and issue your certificate all in one place.",
      "lms.koNote": "Course content is administered in Korean.",
      "lms.total": "Overall progress", "lms.resume": "Resume", "lms.lessons": "Lessons", "lms.course": "Course", "lms.lesson": "Lesson",
      "lms.instructor": "Instructor", "lms.duration": "Duration", "lms.mode.video": "YouTube video", "lms.mode.slide": "Course slide + audio",
      "lms.complete": "✓ Complete this lesson", "lms.completed": "✓ Completed (review)", "lms.next": "Next lesson →",
      "lms.last": "This is the last lesson — check your certificate.", "lms.cast": "🖥 Cast to big screen / external monitor",
      "lms.castNo": "Lessons without a video link are studied with the course slide.", "lms.castOk": "Sent to the big-screen theater — use “Open external monitor window” for your TV.",
      "lms.material": "📘 Lecture notes · materials", "lms.materialLink": "Open material link ↗",
      "lms.saved": "Progress is saved in this browser (localStorage).", "lms.speak": "🔊 Listen to the summary",
      "lms.fallback.kicker": "Default slide · audio alternative", "lms.done": "Completed", "lms.pct": "Progress", "lms.lecturesN": "{n} lessons",
      "lms.cert.h": "Certificate of Completion",
      "lms.cert.lead": "Complete every lesson in a course to issue a certificate. (Static web preview — records are saved only in this browser.)",
      "lms.cert.course": "{name} Certificate", "lms.cert.all": "Full Program Certificate (all {n} lessons in the classroom)",
      "lms.cert.need": "Remaining lessons: {n} — the issue button opens when all are complete.", "lms.cert.issue": "🎓 Issue certificate",
      "lms.cert.view": "View again", "lms.cert.close": "Close", "lms.cert.print": "🖨 Print / Save as PDF",
      "lms.cert.name": "Name (as shown on certificate)", "lms.cert.namePh": "Enter your name", "lms.cert.submit": "Create certificate",
      "lms.cert.noName": "Please enter your name.", "lms.cert.title": "Certificate of Completion", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "This certifies that the above person has completed all lessons of <strong>{course}</strong> ({n} lessons) at the Korea Sports, Culture & Education Association Online Classroom.",
      "lms.cert.f.name": "Name", "lms.cert.f.course": "Course", "lms.cert.f.date": "Date", "lms.cert.f.no": "Certificate No.", "lms.cert.f.issuer": "Issued by",
      "lms.cert.issuer": "Korea Sports, Culture & Education Association (Reg. No. 307-82-83738)",
      "lms.cert.disc": "※ This certificate confirms completion of the Association's own online classroom and is not a nationally accredited license or the original registered private qualification certificate. Registered private qualifications are issued after a separate examination based on pqi.or.kr registration. · This is a static web preview; records are saved only in this browser (localStorage).",
      "lms.cert.printNote": "In the print dialog, choose “Save as PDF” to save a PDF file.",
      "lms.cert.issued": "Certificate issued — {no}", "lms.cert.saved": "My certificates",
      "lms.admin.open": "🎓 Lecture / Video Manager (Admin)", "lms.admin.title": "Lecture / Video Manager — Admin (Demo)",
      "lms.admin.lead": "Add, edit, delete and reorder lessons: course, lesson number, title, instructor, YouTube link, duration, summary and material link. The YouTube embed ID is extracted automatically.",
      "lms.admin.demo": "This screen is for the demo admin. The static demo has no server login, so it opens in “Demo admin mode”.",
      "lms.admin.demoBtn": "Open demo admin mode", "lms.admin.add": "Add lecture", "lms.admin.edit": "Edit", "lms.admin.del": "Delete",
      "lms.admin.save": "Save lecture", "lms.admin.reset": "Reset form", "lms.admin.course": "Course", "lms.admin.order": "Lesson number",
      "lms.admin.labelTitle": "Lecture title", "lms.admin.instructor": "Instructor", "lms.admin.duration": "Duration (e.g. 12 min)",
      "lms.admin.url": "YouTube link (embed ID auto-extracted · empty = slide)", "lms.admin.ytOk": "Embed ID detected: {id}",
      "lms.admin.ytNo": "YouTube link not recognised.", "lms.admin.summary": "Summary", "lms.admin.material": "Lecture notes",
      "lms.admin.materialUrl": "Material link (optional)", "lms.admin.on": "Include in big screen / cast playlist", "lms.admin.needTitle": "Please enter a lecture title.",
      "lms.admin.saved": "Lecture saved.", "lms.admin.deleted": "Lecture deleted.", "lms.admin.empty": "No lectures registered.",
      "lms.admin.close": "Close", "lms.admin.colOrder": "Lesson", "lms.admin.colTitle": "Lecture", "lms.admin.colUrl": "Video/Slide", "lms.admin.colAct": "Actions",
      "lms.admin.confirmDel": "Delete this lecture?",
      "lms.course.c1": "Park Golf Instructor Course", "lms.course.c2": "Senior Wellness & Pilates", "lms.course.c3": "Meditation & Breathing Healing", "lms.course.c4": "K-Food Culture & Fermentation"
    },
    vi: {
      "lms.eyebrow": "ONLINE CLASSROOM", "lms.h2": "Lớp học trực tuyến",
      "lms.lead": "Học theo từng bài của từng khóa bất cứ lúc nào — đánh dấu hoàn thành bài học để tiến độ tự động lưu. Học tiếp, bài kế tiếp, ghi chú giáo trình và cấp chứng nhận đều ở một nơi.",
      "lms.koNote": "Nội dung khóa học được quản lý bằng tiếng Hàn.",
      "lms.total": "Tiến độ tổng", "lms.resume": "Học tiếp", "lms.lessons": "Danh sách bài", "lms.course": "Khóa học", "lms.lesson": "Bài",
      "lms.instructor": "Giảng viên", "lms.duration": "Thời lượng", "lms.mode.video": "Video YouTube", "lms.mode.slide": "Slide giáo trình + âm thanh",
      "lms.complete": "✓ Hoàn thành bài này", "lms.completed": "✓ Đã hoàn thành (xem lại)", "lms.next": "Bài tiếp theo →",
      "lms.last": "Đây là bài cuối — hãy xem chứng nhận của bạn.", "lms.cast": "🖥 Phát lên màn hình lớn / màn hình ngoài",
      "lms.castNo": "Bài không có link video sẽ học bằng slide giáo trình.", "lms.castOk": "Đã phát lên sân khấu màn hình lớn — dùng “Mở cửa sổ màn hình ngoài” cho TV.",
      "lms.material": "📘 Tài liệu · ghi chú giáo trình", "lms.materialLink": "Mở link giáo trình ↗",
      "lms.saved": "Tiến độ được lưu tự động trong trình duyệt này (localStorage).", "lms.speak": "🔊 Nghe tóm tắt",
      "lms.fallback.kicker": "Slide hướng dẫn mặc định · thay thế bằng âm thanh", "lms.done": "Hoàn thành", "lms.pct": "Tiến độ", "lms.lecturesN": "{n} bài",
      "lms.cert.h": "Chứng nhận hoàn thành · Xác nhận đã học",
      "lms.cert.lead": "Hoàn thành tất cả bài của khóa để cấp chứng nhận. (Bản xem trước web tĩnh — hồ sơ chỉ lưu trong trình duyệt này)",
      "lms.cert.course": "Chứng nhận {name}", "lms.cert.all": "Chứng nhận toàn chương trình (toàn bộ {n} bài)",
      "lms.cert.need": "Còn lại: {n} bài — nút cấp sẽ mở khi hoàn thành tất cả.", "lms.cert.issue": "🎓 Cấp chứng nhận",
      "lms.cert.view": "Xem lại", "lms.cert.close": "Đóng", "lms.cert.print": "🖨 In / Lưu PDF",
      "lms.cert.name": "Họ tên (hiển thị trên chứng nhận)", "lms.cert.namePh": "Nhập họ tên", "lms.cert.submit": "Tạo chứng nhận",
      "lms.cert.noName": "Vui lòng nhập họ tên.", "lms.cert.title": "Chứng nhận hoàn thành", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "Chứng nhận người có tên trên đã hoàn thành tất cả các bài ({n} bài) của <strong>{course}</strong> tại Lớp học trực tuyến Hiệp hội Thể thao, Văn hóa & Giáo dục Hàn Quốc.",
      "lms.cert.f.name": "Họ tên", "lms.cert.f.course": "Khóa học", "lms.cert.f.date": "Ngày hoàn thành", "lms.cert.f.no": "Số chứng nhận", "lms.cert.f.issuer": "Đơn vị cấp",
      "lms.cert.issuer": "Hiệp hội Thể thao, Văn hóa & Giáo dục Hàn Quốc (Mã số 307-82-83738)",
      "lms.cert.disc": "※ Chứng nhận này xác nhận việc hoàn thành lớp học trực tuyến do Hiệp hội tự vận hành, không phải chứng chỉ quốc gia hay chứng chỉ tư nhân đã đăng ký bản gốc. Chứng chỉ tư nhân đã đăng ký được cấp sau kỳ sát hạch riêng theo thông tin đăng ký trên pqi.or.kr. · Đây là bản xem trước web tĩnh, hồ sơ chỉ lưu trong trình duyệt này (localStorage).",
      "lms.cert.printNote": "Trong hộp thoại in, chọn “Lưu dưới dạng PDF” để lưu file PDF.",
      "lms.cert.issued": "Đã cấp chứng nhận — {no}", "lms.cert.saved": "Chứng nhận đã cấp của tôi",
      "lms.admin.open": "🎓 Quản lý bài giảng / video (Quản trị)", "lms.admin.title": "Quản lý bài giảng / video — Quản trị (Demo)",
      "lms.admin.lead": "Thêm, sửa, xoá và sắp xếp bài: khóa học, số bài, tiêu đề, giảng viên, link YouTube, thời lượng, tóm tắt và link giáo trình. ID nhúng YouTube được tự động tách.",
      "lms.admin.demo": "Màn hình này dành cho quản trị (demo). Bản demo tĩnh không có đăng nhập máy chủ nên mở bằng “Chế độ quản trị demo”.",
      "lms.admin.demoBtn": "Mở chế độ quản trị demo", "lms.admin.add": "Thêm bài giảng", "lms.admin.edit": "Sửa", "lms.admin.del": "Xoá",
      "lms.admin.save": "Lưu bài giảng", "lms.admin.reset": "Làm mới biểu mẫu", "lms.admin.course": "Khóa học", "lms.admin.order": "Số bài",
      "lms.admin.labelTitle": "Tiêu đề bài giảng", "lms.admin.instructor": "Giảng viên", "lms.admin.duration": "Thời lượng (vd: 12 phút)",
      "lms.admin.url": "Link YouTube (tự tách ID nhúng · trống = slide)", "lms.admin.ytOk": "Đã nhận ID nhúng: {id}",
      "lms.admin.ytNo": "Không nhận diện được link YouTube.", "lms.admin.summary": "Tóm tắt", "lms.admin.material": "Ghi chú giáo trình",
      "lms.admin.materialUrl": "Link giáo trình (tùy chọn)", "lms.admin.on": "Đưa vào danh sách phát màn hình lớn", "lms.admin.needTitle": "Vui lòng nhập tiêu đề bài giảng.",
      "lms.admin.saved": "Đã lưu bài giảng.", "lms.admin.deleted": "Đã xoá bài giảng.", "lms.admin.empty": "Chưa có bài giảng nào.",
      "lms.admin.close": "Đóng", "lms.admin.colOrder": "Bài", "lms.admin.colTitle": "Bài giảng", "lms.admin.colUrl": "Video/Slide", "lms.admin.colAct": "Thao tác",
      "lms.admin.confirmDel": "Xoá bài giảng này?",
      "lms.course.c1": "Khóa giảng viên Park Golf", "lms.course.c2": "Vận động sức khỏe & Pilates cho người cao tuổi", "lms.course.c3": "Thiền & hơi thở chữa lành", "lms.course.c4": "Văn hóa K-Food & lên men"
    },
    th: {
      "lms.eyebrow": "ONLINE CLASSROOM", "lms.h2": "ห้องเรียนออนไลน์",
      "lms.lead": "เรียนทีละบทของแต่ละหลักสูตรได้ตามเวลาที่สะดวก — ทำเครื่องหมายจบบทเพื่อบันทึกความคืบหน้าอัตโนมัติ เรียนต่อ บทถัดไป บันทึกตำรา และออกใบรับรอง ได้ในที่เดียว",
      "lms.koNote": "เนื้อหาหลักสูตรจัดการเป็นภาษาเกาหลี",
      "lms.total": "ความคืบหน้ารวม", "lms.resume": "เรียนต่อ", "lms.lessons": "รายการบทเรียน", "lms.course": "หลักสูตร", "lms.lesson": "บท",
      "lms.instructor": "ผู้สอน", "lms.duration": "เวลาเรียน", "lms.mode.video": "วิดีโอ YouTube", "lms.mode.slide": "สไลด์ตำรา + เสียง",
      "lms.complete": "✓ จบบทนี้", "lms.completed": "✓ จบแล้ว (ทบทวน)", "lms.next": "บทถัดไป →",
      "lms.last": "นี่คือบทสุดท้าย — ตรวจสอบใบรับรองของคุณ", "lms.cast": "🖥 ฉายขึ้นจอใหญ่ / จอภายนอก",
      "lms.castNo": "บทที่ไม่มีลิงก์วิดีโอจะเรียนด้วยสไลด์ตำรา", "lms.castOk": "ส่งขึ้นโรงภาพยนตร์จอใหญ่แล้ว — ใช้ “เปิดหน้าต่างจอภายนอก” สำหรับทีวี",
      "lms.material": "📘 เอกสาร · บันทึกตำรา", "lms.materialLink": "เปิดลิงก์ตำรา ↗",
      "lms.saved": "บันทึกความคืบหน้าในเบราว์เซอร์นี้ (localStorage) โดยอัตโนมัติ", "lms.speak": "🔊 ฟังสรุปด้วยเสียง",
      "lms.fallback.kicker": "สไลด์แนะนำเริ่มต้น · แทนด้วยเสียง", "lms.done": "จบบท", "lms.pct": "ความคืบหน้า", "lms.lecturesN": "{n} บท",
      "lms.cert.h": "ใบรับรองการเรียนจบ · หนังสือรับรองการเรียน",
      "lms.cert.lead": "เรียนจบทุกบทของหลักสูตรเพื่อออกใบรับรอง (ตัวอย่างเว็บแบบสแตติก — บันทึกอยู่ในเบราว์เซอร์นี้เท่านั้น)",
      "lms.cert.course": "ใบรับรอง {name}", "lms.cert.all": "ใบรับรองทั้งหลักสูตร (ทั้งหมด {n} บท)",
      "lms.cert.need": "เหลืออีก {n} บท — ปุ่มออกจะเปิดเมื่อเรียนจบทั้งหมด", "lms.cert.issue": "🎓 ออกใบรับรอง",
      "lms.cert.view": "ดูอีกครั้ง", "lms.cert.close": "ปิด", "lms.cert.print": "🖨 พิมพ์ / บันทึก PDF",
      "lms.cert.name": "ชื่อ-นามสกุล (แสดงบนใบรับรอง)", "lms.cert.namePh": "กรอกชื่อของคุณ", "lms.cert.submit": "สร้างใบรับรอง",
      "lms.cert.noName": "กรุณากรอกชื่อ", "lms.cert.title": "ใบรับรองการเรียนจบ", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "ขอรับรองว่าบุคคลข้างต้นได้เรียนจบทุกบท ({n} บท) ของ <strong>{course}</strong> ในห้องเรียนออนไลน์ของสมาคมกีฬา วัฒนธรรม และการศึกษาสาธารณรัฐเกาหลี",
      "lms.cert.f.name": "ชื่อ", "lms.cert.f.course": "หลักสูตร", "lms.cert.f.date": "วันที่จบ", "lms.cert.f.no": "เลขที่ใบรับรอง", "lms.cert.f.issuer": "ออกโดย",
      "lms.cert.issuer": "สมาคมกีฬา วัฒนธรรม และการศึกษาสาธารณรัฐเกาหลี (ทะเบียน 307-82-83738)",
      "lms.cert.disc": "※ ใบรับรองนี้ยืนยันการเรียนจบห้องเรียนออนไลน์ที่สมาคมจัดเอง ไม่ใช่ใบประกาศนียบัตรระดับชาติหรือใบรับรองคุณวุฒิเอกชนที่ขึ้นทะเบียนตัวจริง คุณวุฒิเอกชนที่ขึ้นทะเบียนจะออกหลังการสอบแยกตามข้อมูลทะเบียนบน pqi.or.kr · นี่คือตัวอย่างเว็บแบบสแตติก บันทึกเก็บไว้ในเบราว์เซอร์นี้เท่านั้น (localStorage)",
      "lms.cert.printNote": "ในหน้าต่างพิมพ์ ให้เลือก “บันทึกเป็น PDF” เพื่อเก็บไฟล์ PDF",
      "lms.cert.issued": "ออกใบรับรองแล้ว — {no}", "lms.cert.saved": "ใบรับรองของฉัน",
      "lms.admin.open": "🎓 จัดการบทเรียน / วิดีโอ (ผู้ดูแล)", "lms.admin.title": "จัดการบทเรียน / วิดีโอ — ผู้ดูแล (เดโม)",
      "lms.admin.lead": "เพิ่ม แก้ไข ลบ และจัดลำดับบทเรียน: หลักสูตร เลขบท ชื่อ ผู้สอน ลิงก์ YouTube เวลา สรุป และลิงก์ตำรา ระบบจะดึง ID ฝัง YouTube ให้อัตโนมัติ",
      "lms.admin.demo": "หน้านี้สำหรับผู้ดูแล (เดโม) เดโมแบบสแตติกไม่มีล็อกอินเซิร์ฟเวอร์ จึงเปิดด้วย “โหมดผู้ดูแลเดโม”",
      "lms.admin.demoBtn": "เปิดโหมดผู้ดูแลเดโม", "lms.admin.add": "เพิ่มบทเรียน", "lms.admin.edit": "แก้ไข", "lms.admin.del": "ลบ",
      "lms.admin.save": "บันทึกบทเรียน", "lms.admin.reset": "รีเซ็ตฟอร์ม", "lms.admin.course": "หลักสูตร", "lms.admin.order": "เลขบท",
      "lms.admin.labelTitle": "ชื่อบทเรียน", "lms.admin.instructor": "ผู้สอน", "lms.admin.duration": "เวลาเรียน (เช่น 12 นาที)",
      "lms.admin.url": "ลิงก์ YouTube (ดึง ID ฝังอัตโนมัติ · เว้นว่าง = สไลด์)", "lms.admin.ytOk": "พบ ID ฝัง: {id}",
      "lms.admin.ytNo": "ไม่รู้จักลิงก์ YouTube", "lms.admin.summary": "สรุป", "lms.admin.material": "บันทึกตำรา",
      "lms.admin.materialUrl": "ลิงก์ตำรา (ไม่บังคับ)", "lms.admin.on": "รวมในรายการฉายจอใหญ่", "lms.admin.needTitle": "กรุณากรอกชื่อบทเรียน",
      "lms.admin.saved": "บันทึกบทเรียนแล้ว", "lms.admin.deleted": "ลบบทเรียนแล้ว", "lms.admin.empty": "ยังไม่มีบทเรียน",
      "lms.admin.close": "ปิด", "lms.admin.colOrder": "บท", "lms.admin.colTitle": "บทเรียน", "lms.admin.colUrl": "วิดีโอ/สไลด์", "lms.admin.colAct": "จัดการ",
      "lms.admin.confirmDel": "ลบบทเรียนนี้หรือไม่?",
      "lms.course.c1": "หลักสูตรผู้สอนพาร์กกอล์ฟ", "lms.course.c2": "ออกกำลังกายเพื่อสุขภาพและพิลาทิสสำหรับผู้สูงอายุ", "lms.course.c3": "สมาธิและการหายใจบำบัด", "lms.course.c4": "วัฒนธรรม K-Food และการหมัก"
    },
    zh: {
      "lms.eyebrow": "ONLINE CLASSROOM", "lms.h2": "在线教室",
      "lms.lead": "可按课程、按课时随时学习，勾选课时完成后进度自动保存。继续学习、下一课、教材笔记与结业证书一站完成。",
      "lms.koNote": "课程内容以韩文提供。",
      "lms.total": "总进度", "lms.resume": "继续学习", "lms.lessons": "课时列表", "lms.course": "课程", "lms.lesson": "课时",
      "lms.instructor": "讲师", "lms.duration": "时长", "lms.mode.video": "YouTube 视频", "lms.mode.slide": "教材幻灯片 + 语音",
      "lms.complete": "✓ 完成本课时", "lms.completed": "✓ 已完成（再看）", "lms.next": "下一课 →",
      "lms.last": "这是最后一课 — 请查看您的结业证书。", "lms.cast": "🖥 投屏到大屏幕 / 外接显示器",
      "lms.castNo": "没有视频链接的课时以教材幻灯片学习。", "lms.castOk": "已投放到大屏影院 — 可用“打开外接显示器窗口”投到电视。",
      "lms.material": "📘 讲义 · 教材笔记", "lms.materialLink": "打开教材链接 ↗",
      "lms.saved": "进度自动保存在本浏览器(localStorage)。", "lms.speak": "🔊 语音听摘要",
      "lms.fallback.kicker": "默认引导幻灯片 · 语音替代", "lms.done": "已完成", "lms.pct": "进度", "lms.lecturesN": "{n}课时",
      "lms.cert.h": "结业证书 · 学习确认书",
      "lms.cert.lead": "完成课程的全部课时即可颁发证书。（静态网页预览 — 记录仅保存在本浏览器）",
      "lms.cert.course": "{name} 结业证书", "lms.cert.all": "全课程结业证书（在线教室共 {n} 课时）",
      "lms.cert.need": "剩余课时：{n} — 全部完成后颁发按钮将开启。", "lms.cert.issue": "🎓 颁发证书",
      "lms.cert.view": "再次查看", "lms.cert.close": "关闭", "lms.cert.print": "🖨 打印 / 保存为PDF",
      "lms.cert.name": "姓名（显示在证书上）", "lms.cert.namePh": "请输入姓名", "lms.cert.submit": "生成证书",
      "lms.cert.noName": "请输入姓名。", "lms.cert.title": "结业证书", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "兹证明上列人员已完成大韩体育文化教育协会在线教室 <strong>{course}</strong> 的全部 {n} 课时，特发此证。",
      "lms.cert.f.name": "姓名", "lms.cert.f.course": "课程名", "lms.cert.f.date": "结业日期", "lms.cert.f.no": "证书编号", "lms.cert.f.issuer": "颁发机构",
      "lms.cert.issuer": "大韩体育文化教育协会（固有编号 307-82-83738）",
      "lms.cert.disc": "※ 本证书确认大韩体育文化教育协会自营在线教室的学习完成事实，并非国家公认资格证或注册民间资格证原件。注册民间资格证依据 pqi.or.kr 注册信息另行考试后颁发。· 本页面为静态网页预览，颁发记录仅保存在本浏览器(localStorage)。",
      "lms.cert.printNote": "在打印窗口选择“另存为PDF”即可保存PDF文件。",
      "lms.cert.issued": "证书已颁发 — {no}", "lms.cert.saved": "我已领取的证书",
      "lms.admin.open": "🎓 课程·视频管理（管理员）", "lms.admin.title": "课程·视频管理 — 管理员（演示）",
      "lms.admin.lead": "可添加、修改、删除并上下调整课时：课程分类、课时序号、课程标题、讲师名、YouTube链接、时长、摘要和教材链接。YouTube链接自动提取嵌入ID。",
      "lms.admin.demo": "此页面仅供管理员（演示）使用。静态演示无服务器认证，以“演示管理员模式”打开。",
      "lms.admin.demoBtn": "打开演示管理员模式", "lms.admin.add": "添加新课程", "lms.admin.edit": "修改", "lms.admin.del": "删除",
      "lms.admin.save": "保存课程", "lms.admin.reset": "重置表单", "lms.admin.course": "课程分类", "lms.admin.order": "课时序号",
      "lms.admin.labelTitle": "课程标题", "lms.admin.instructor": "讲师名", "lms.admin.duration": "时长（例：12分钟）",
      "lms.admin.url": "YouTube链接（自动提取嵌入ID · 留空则用幻灯片）", "lms.admin.ytOk": "已识别嵌入ID：{id}",
      "lms.admin.ytNo": "无法识别YouTube链接。", "lms.admin.summary": "课程摘要", "lms.admin.material": "教材笔记",
      "lms.admin.materialUrl": "教材链接（可选）", "lms.admin.on": "纳入大屏·投放编排", "lms.admin.needTitle": "请输入课程标题。",
      "lms.admin.saved": "课程已保存。", "lms.admin.deleted": "课程已删除。", "lms.admin.empty": "暂无课程。",
      "lms.admin.close": "关闭", "lms.admin.colOrder": "课时", "lms.admin.colTitle": "课程", "lms.admin.colUrl": "视频/幻灯片", "lms.admin.colAct": "操作",
      "lms.admin.confirmDel": "要删除此课程吗？",
      "lms.course.c1": "公园高尔夫球指导员课程", "lms.course.c2": "老年健康运动·普拉提", "lms.course.c3": "冥想·呼吸疗愈", "lms.course.c4": "K-Food 文化·发酵"
    },
    ja: {
      "lms.eyebrow": "ONLINE CLASSROOM", "lms.h2": "オンライン教室",
      "lms.lead": "講座ごと・課ごとに好きな時間に受講でき、課の完了チェックで進捗が自動保存されます。続きから受講・次の講義・教材メモ・修了証発行まで一か所で。",
      "lms.koNote": "講座内容は韓国語で運営されています。",
      "lms.total": "全体の進捗", "lms.resume": "続きから", "lms.lessons": "課一覧", "lms.course": "講座", "lms.lesson": "課",
      "lms.instructor": "講師", "lms.duration": "再生時間", "lms.mode.video": "YouTube動画", "lms.mode.slide": "教材スライド＋音声",
      "lms.complete": "✓ この課を完了", "lms.completed": "✓ 完了（再視聴）", "lms.next": "次の講義 →",
      "lms.last": "最後の課です — 修了証をご確認ください。", "lms.cast": "🖥 大画面・外部モニターへ送出",
      "lms.castNo": "動画リンクのない課は教材スライドで学習します。", "lms.castOk": "大画面シアターへ送出しました — 「外部モニター送出ウィンドウを開く」でTVに表示できます。",
      "lms.material": "📘 講義資料・教材メモ", "lms.materialLink": "教材リンクを開く ↗",
      "lms.saved": "進捗はこのブラウザ(localStorage)に自動保存されます。", "lms.speak": "🔊 要約を音声で聴く",
      "lms.fallback.kicker": "基本案内スライド・音声代替", "lms.done": "課完了", "lms.pct": "進捗率", "lms.lecturesN": "{n}課",
      "lms.cert.h": "修了証・受講確認書",
      "lms.cert.lead": "講座の全課を完了すると修了証を発行できます。（静的ウェブプレビュー — 発行記録はこのブラウザにのみ保存）",
      "lms.cert.course": "{name} 修了証", "lms.cert.all": "全講座修了証（オンライン教室 全{n}課）",
      "lms.cert.need": "残り {n} 課 — すべて完了すると発行ボタンが開きます。", "lms.cert.issue": "🎓 修了証を発行",
      "lms.cert.view": "再表示", "lms.cert.close": "閉じる", "lms.cert.print": "🖨 印刷 / PDF保存",
      "lms.cert.name": "氏名（修了証に表示）", "lms.cert.namePh": "氏名を入力", "lms.cert.submit": "修了証を作成",
      "lms.cert.noName": "氏名を入力してください。", "lms.cert.title": "修了証", "lms.cert.sub": "CERTIFICATE OF COMPLETION",
      "lms.cert.body": "上記の者は、大韓スポーツ文化教育協会オンライン教室の <strong>{course}</strong>（全{n}課）をすべて修了したことを証明します。",
      "lms.cert.f.name": "氏名", "lms.cert.f.course": "講座名", "lms.cert.f.date": "修了日", "lms.cert.f.no": "発行番号", "lms.cert.f.issuer": "発行機関",
      "lms.cert.issuer": "大韓スポーツ文化教育協会（固有番号 307-82-83738）",
      "lms.cert.disc": "※ 本修了証は大韓スポーツ文化教育協会が自ら運営するオンライン教室の受講完了を確認する文書であり、国家公認資格証・登録民間資格証の原本ではありません。登録民間資格証は pqi.or.kr の登録情報に基づき別途の検定を経て発行されます。· このページは静的ウェブプレビューで、発行記録はこのブラウザ(localStorage)にのみ保存されます。",
      "lms.cert.printNote": "印刷ダイアログでプリンターの代わりに「PDFに保存」を選ぶとPDFファイルで保存されます。",
      "lms.cert.issued": "修了証を発行しました — {no}", "lms.cert.saved": "発行済みの修了証",
      "lms.admin.open": "🎓 講義・動画管理（管理者）", "lms.admin.title": "講義・動画管理 — 管理者（デモ）",
      "lms.admin.lead": "講座区分・課番号・講義タイトル・講師名・YouTubeリンク・再生時間・要約・教材リンクを追加・修正・削除し、↑↓で順序を並べ替えできます。YouTubeリンクは埋め込みIDを自動抽出します。",
      "lms.admin.demo": "この画面は管理者（デモ）専用です。静的デモにはサーバー認証がないため「デモ管理者モード」で開きます。",
      "lms.admin.demoBtn": "デモ管理者モードで開く", "lms.admin.add": "新しい講義を追加", "lms.admin.edit": "修正", "lms.admin.del": "削除",
      "lms.admin.save": "講義を保存", "lms.admin.reset": "フォームを初期化", "lms.admin.course": "講座区分", "lms.admin.order": "課番号",
      "lms.admin.labelTitle": "講義タイトル", "lms.admin.instructor": "講師名", "lms.admin.duration": "再生時間（例：12分）",
      "lms.admin.url": "YouTubeリンク（埋め込みID自動抽出・空欄は教材スライド）", "lms.admin.ytOk": "埋め込みIDを抽出: {id}",
      "lms.admin.ytNo": "YouTubeリンクを認識できませんでした。", "lms.admin.summary": "講義要約", "lms.admin.material": "教材メモ",
      "lms.admin.materialUrl": "教材リンク（任意）", "lms.admin.on": "大画面・送出編成に含める", "lms.admin.needTitle": "講義タイトルを入力してください。",
      "lms.admin.saved": "講義を保存しました。", "lms.admin.deleted": "講義を削除しました。", "lms.admin.empty": "登録された講義がありません。",
      "lms.admin.close": "閉じる", "lms.admin.colOrder": "課", "lms.admin.colTitle": "講義", "lms.admin.colUrl": "動画/スライド", "lms.admin.colAct": "処理",
      "lms.admin.confirmDel": "この講義を削除しますか？",
      "lms.course.c1": "パークゴルフ指導者講座", "lms.course.c2": "シニア健康運動・ピラティス", "lms.course.c3": "瞑想・呼吸ヒーリング", "lms.course.c4": "K-FOOD文化・発酵"
    }
  };

  D.ko["lms.notDone"] = "학습 전"; D.en["lms.notDone"] = "Not yet"; D.vi["lms.notDone"] = "Chưa học"; D.th["lms.notDone"] = "ยังไม่เรียน"; D.zh["lms.notDone"] = "未学习"; D.ja["lms.notDone"] = "未学習";
  D.ko["lms.cert.allName"] = "온라인 강의실 전체 과정"; D.en["lms.cert.allName"] = "Online Classroom — All Courses"; D.vi["lms.cert.allName"] = "Toàn bộ lớp học trực tuyến"; D.th["lms.cert.allName"] = "ห้องเรียนออนไลน์ทั้งหลักสูตร"; D.zh["lms.cert.allName"] = "在线教室全课程"; D.ja["lms.cert.allName"] = "オンライン教室 全講座";

  /* 한국JJ 수강 신청·카드결제 연결 문구 (2026-12-28) */
  D.ko["lms.pay.title"] = "수강 신청 · 카드결제 (한국JJ)";
  D.ko["lms.pay.btn"] = "💳 수강 신청 · 카드결제 (한국JJ)";
  D.ko["lms.pay.allBtn"] = "💳 한국JJ 전체 강좌 보기";
  D.ko["lms.pay.note"] = "자격과정 수강 신청 및 카드결제·평생교육이용권 결제는 협회 연계 교육기관 한국JJ인재개발진흥원에서 안전하게 진행됩니다.";
  D.en["lms.pay.title"] = "Enrollment · Card payment (Korea JJ)";
  D.en["lms.pay.btn"] = "💳 Enroll · Card payment (Korea JJ)";
  D.en["lms.pay.allBtn"] = "💳 View all Korea JJ courses";
  D.en["lms.pay.note"] = "Enrollment for qualification courses, card payment and Lifelong Education Voucher payment are securely processed by the partner training institution Korea JJ Human Resources Development Institute.";
  D.vi["lms.pay.title"] = "Đăng ký học · Thanh toán thẻ (Korea JJ)";
  D.vi["lms.pay.btn"] = "💳 Đăng ký học · Thanh toán thẻ (Korea JJ)";
  D.vi["lms.pay.allBtn"] = "💳 Xem toàn bộ khóa học Korea JJ";
  D.vi["lms.pay.note"] = "Việc đăng ký học khóa chứng chỉ, thanh toán bằng thẻ và thanh toán bằng Phiếu giáo dục suốt đời được thực hiện an toàn tại cơ sở đào tạo liên kết Viện Phát triển Nhân lực Korea JJ.";
  D.th["lms.pay.title"] = "สมัครเรียน · ชำระด้วยบัตร (Korea JJ)";
  D.th["lms.pay.btn"] = "💳 สมัครเรียน · ชำระด้วยบัตร (Korea JJ)";
  D.th["lms.pay.allBtn"] = "💳 ดูหลักสูตร Korea JJ ทั้งหมด";
  D.th["lms.pay.note"] = "การสมัครเรียนหลักสูตรคุณวุฒิ การชำระด้วยบัตร และการชำระด้วยคูปองการศึกษาตลอดชีวิต ดำเนินการอย่างปลอดภัยโดยสถาบันการศึกษาที่เชื่อมโยง สถาบันพัฒนาทรัพยากรมนุษย์ Korea JJ";
  D.zh["lms.pay.title"] = "课程报名 · 信用卡支付（韩国JJ）";
  D.zh["lms.pay.btn"] = "💳 课程报名 · 信用卡支付（韩国JJ）";
  D.zh["lms.pay.allBtn"] = "💳 查看韩国JJ全部课程";
  D.zh["lms.pay.note"] = "资格课程报名、信用卡支付及终身教育券支付由协会联动教育机构韩国JJ人才开发振兴院安全办理。";
  D.ja["lms.pay.title"] = "受講申込・カード決済 (韓国JJ)";
  D.ja["lms.pay.btn"] = "💳 受講申込・カード決済 (韓国JJ)";
  D.ja["lms.pay.allBtn"] = "💳 韓国JJ 全講座を見る";
  D.ja["lms.pay.note"] = "資格講座のお申し込み、カード決済、生涯教育利用券による決済は、協会連携教育機関の韓国JJ人材開発振興院にて安全に手続きを行います。";

  function t(k, vars) {
    var s = (D[lang()] && D[lang()][k]) || D.ko[k] || k;
    if (vars) Object.keys(vars).forEach(function (x) { s = s.replace(new RegExp("\\{" + x + "\\}", "g"), vars[x]); });
    return s;
  }

  var COURSES = [
    { id: "c1", key: "lms.course.c1" },
    { id: "c2", key: "lms.course.c2" },
    { id: "c3", key: "lms.course.c3" },
    { id: "c4", key: "lms.course.c4" }
  ];

  /* 한국JJ인재개발진흥원(협회 연계 교육기관) 수강 신청·카드결제 연결
   * 2026-12-28 실측 확인: /course-detail/?course_id=4 파크골프지도사 1급(HTTP 200)
   *   c2 → course_id=20 시니어건강운동지도사, c4 → course_id=30 K푸드 문화지도사
   *   c3(명상·호흡 힐링)은 한국JJ에 같은 과정이 없어 전체 강좌 목록(/course/)으로 연결 */
  var JJ_BASE = "https://한국jj인재개발진흥원.com";
  var JJ_COURSE = { c1: "/course-detail/?course_id=4", c2: "/course-detail/?course_id=20", c3: "", c4: "/course-detail/?course_id=30" };
  function jjUrl(cid) { return JJ_BASE + (JJ_COURSE[cid] || "/course/"); }

  function defaults() {
    return [
      { id: "L-c1-1", course: "c1", order: 1, title: "파크골프의 이해와 장비 — 파크골프지도사 1급 1강", instructor: "한국JJ인재개발진흥원 협력 강의", duration: "12분", url: "https://youtu.be/0wf16EmQ710",
        summary: "파크골프의 역사와 경기 방식, 클럽·공 등 기본 장비와 안전 수칙을 살펴봅니다.", material: "교재 메모: 파크골프는 1인 1클럽으로 넓은 잔디구장에서 적은 타수로 완주하는 생활체육입니다.", materialUrl: "", on: true },
      { id: "L-c1-2", course: "c1", order: 2, title: "그립과 어드레스 자세", instructor: "협회 교육위원", duration: "16분", url: "",
        summary: "퍼팅 그립의 종류, 두 발과 어깨 정렬, 공 위치와 시선을 잡는 방법을 배웁니다.", material: "교재 메모: 어드레스에서 두 발은 어깨너비, 무게는 양발에 고르게 둡니다.", materialUrl: "", on: true },
      { id: "L-c1-3", course: "c1", order: 3, title: "스윙·퍼팅·어프로치 지도법", instructor: "협회 교육위원", duration: "18분", url: "",
        summary: "퍼팅·어프로치·티샷의 기본 동작과 초보자를 지도할 때 흔한 실수를 다룹니다.", material: "교재 메모: 스윙은 어깨 회전으로, 머리는 공 뒤에 고정합니다.", materialUrl: "", on: true },
      { id: "L-c1-4", course: "c1", order: 4, title: "안전관리와 현장 지도 실습", instructor: "협회 교육위원", duration: "14분", url: "",
        summary: "구장 안전 수칙, 응급상황 대처, 수업 진행과 역할 분담을 배웁니다.", material: "교재 메모: 스윙 전 주변 확인 · 물·모자 준비 · 무리한 동작 금지.", materialUrl: "", on: true },
      { id: "L-c1-5", course: "c1", order: 5, title: "파크골프 1분 꿀팁·규정 9회차 — 공 찾는 시간은 3분! 예비공 없으면 실격", instructor: "조영덕 (파크골프지도사·심판 1급)", duration: "1분", url: "https://youtube.com/shorts/Lnrw8yaZviw",
        summary: "공 찾는 시간 3분, 예비공이 없어 경기 진행이 안 되면 경기 실격 — 제23조(분실 또는 OB의 공)를 조영덕·조하늘 대화로 정리합니다.", material: "교재 메모: 분실구 2벌타 · 분실 추정 지점 2클럽 이내 예비공 · 3분 이상 지연도 2벌타(부칙 14).", materialUrl: "https://news.w-love.co.kr/news/460/", on: true },
      { id: "L-c1-6", course: "c1", order: 6, title: "파크골프 1분 꿀팁·규정 10회차 — 물웅덩이·수리지·배수구에 빠지면? 무벌타 구제!", instructor: "조영덕 (파크골프지도사·심판 1급)", duration: "1분", url: "https://youtube.com/shorts/mq8X0O-hizM",
        summary: "수리지·캐주얼 워터·배수구·스프링 쿨러·예비 홀컵 위에 공이 놓이면 무벌타 구제 — 제22-2조 2항·제22-4조·제22-5조를 조영덕·조하늘 대화로 정리합니다.", material: "교재 메모: 경계선에서 깃대 보고 2클럽 이내 · 벙커 안 물웅덩이는 벙커 안에 · 2클럽 초과·홀컵 가깝게 놓으면 2벌타.", materialUrl: "https://news.w-love.co.kr/news/507/", on: true },
      { id: "L-c1-7", course: "c1", order: 7, title: "파크골프 1분 꿀팁·규정 11회차 — OB 경계선 근처 공, 혼자 판단하면? 2벌타 추가!", instructor: "조영덕 (파크골프지도사·심판 1급)", duration: "1분", url: "https://youtube.com/shorts/KDokrh2dv6k",
        summary: "OB 경계선 근처 판정은 본인이 먼저 판단하고 동반자 모두의 확인 — 동반자 확인 없이 임의로 경기하면 OB로 간주하고, 그 위치가 경계선 밖으로 확인되면 OB 처치 방법 위반의 2벌타를 추가합니다. 그린 주변 OB 라인과 OB 말뚝은 OB 라인 우선, 지면에서 떠 있는 OB선은 밟고 쳐도 무벌타 — 제23조 3·4항·부칙 12-다를 조영덕·조하늘 대화로 정리합니다.", material: "교재 메모: 경계선 근처 OB는 동반자 전원 확인 · 그린 주변 OB 라인 우선 · 떠 있는 OB선 밟고 샷은 무벌타(부칙 12-다).", materialUrl: "https://news.w-love.co.kr/news/538/", on: true },
      { id: "L-c1-8", course: "c1", order: 8, title: "파크골프 1분 꿀팁·규정 12회차 — 다른 홀로 잘못 들어갔다면? 2벌타 + 원래 홀로!", instructor: "조영덕 (파크골프지도사·심판 1급)", duration: "1분", url: "https://youtube.com/shorts/6O7iKv69ZPk",
        summary: "다른 홀로 진입하여 티잉 그라운드에서 1명 이상 티샷을 하면 조원 모두 그 홀을 홀아웃하고 원래 순서의 홀로 되돌아가서 경기 — 잘못 진행한 1개 홀에 대해 2벌타(제15-3조 1항). 연속으로 잘못 경기하면 모든 홀 수만큼 2벌타씩 부여하고 원래 홀 타수 기록 시 더블파를 적용하지 않습니다(제15-3조 2항·부칙 20). 다른 홀로 공이 넘어가 진입할 때는 그 홀 경기자의 양해를 받아야 합니다(제2조 4항).", material: "교재 메모: 다른 홀 티샷 → 홀아웃 후 원래 홀로 복귀 · 1개 홀당 2벌타 · 2개 홀이면 4벌타(부칙 20) · 다른 홀로 공이 넘어가면 그 홀 경기자 양해(제2조 4항).", materialUrl: "https://news.w-love.co.kr/news/596/", on: true },
      { id: "L-c1-9", course: "c1", order: 9, title: "파크골프 1분 꿀팁·규정 13회차 — 티샷 공이 티잉 그라운드 안이나 뒤로 넘어가면?", instructor: "조영덕 (파크골프지도사·심판 1급)", duration: "1분", url: "https://youtube.com/shorts/IdCFfG8l1CM",
        summary: "티샷한 공이 티잉 그라운드 안에 놓이면 벌타 없이 그 자리에서 연속하여 세컨드샷을 쳐야 합니다(제15-2조 2항). 장애물을 맞고 티잉 그라운드 후면에 정지하면 OB로 판정해 2벌타이고, 후면 경계선을 벗어난 지점에서 깃대를 보고 수직 방향으로 서서 양팔을 벌려 좌·우측으로 2클럽 이내에 샷이 가능한 지점에 공을 놓고 다음 경기를 합니다(제15-2조 5항·부칙 1 상황별 경기규칙 3-사). 스트로크에 의하지 않고 무의식적으로 클럽이 공에 접촉해 공이 티에서 떨어지면 1타를 가산하지 않고 다시 티샷을 합니다(제15-1조 6항).", material: "교재 메모: 티잉 그라운드 안에 놓이면 연속 세컨드샷 · 후면 정지 → OB 2벌타, 경계선에서 깃대 보고 2클럽 이내 · 무의식적 클럽 접촉으로 떨어지면 재티샷(제15-1조 6항).", materialUrl: "https://news.w-love.co.kr/news/635/", on: true },
      { id: "L-c2-1", course: "c2", order: 1, title: "시니어 신체 특성과 운동 원칙", instructor: "협회 교육위원", duration: "15분", url: "",
        summary: "고령자의 근력·관절·균형 특성을 이해하고 강도와 속도를 조절하는 원칙을 배웁니다.", material: "교재 메모: 통증이 있으면 멈추고, 호흡을 참지 않으며, 천천히 진행합니다.", materialUrl: "", on: true },
      { id: "L-c2-2", course: "c2", order: 2, title: "의자 요가와 체어워킹", instructor: "협회 교육위원", duration: "17분", url: "",
        summary: "의자에 앉아 하는 요가 동작과 체어워킹으로 전신을 부드럽게 움직입니다.", material: "교재 메모: 의자는 흔들리지 않는 고정 의자를 사용합니다.", materialUrl: "", on: true },
      { id: "L-c2-3", course: "c2", order: 3, title: "필라테스 호흡과 코어 안정화", instructor: "협회 교육위원", duration: "16분", url: "",
        summary: "옆구리 호흡과 복부·골반 안정화 동작을 안전하게 지도하는 방법을 배웁니다.", material: "교재 메모: 숨을 내쉴 때 복부를 살짝 끌어당겨 코어를 켭니다.", materialUrl: "", on: true },
      { id: "L-c2-4", course: "c2", order: 4, title: "낙상 예방 균형 훈련", instructor: "협회 교육위원", duration: "13분", url: "",
        summary: "단계별 균형 훈련과 낙상 예방 환경 점검, 지도 시 주의사항을 배웁니다.", material: "교재 메모: 벽·지지대를 가까이 두고 옆에서 보조합니다.", materialUrl: "", on: true },
      { id: "L-c3-1", course: "c3", order: 1, title: "4-4-4 호흡의 원리와 효과", instructor: "협회 교육위원", duration: "10분", url: "",
        summary: "4초 들이쉬고 4초 멈추고 4초 내쉬는 호흡이 몸과 마음에 미치는 효과를 배웁니다.", material: "교재 메모: 어지러우면 바로 멈추고 평소 호흡으로 돌아옵니다.", materialUrl: "", on: true },
      { id: "L-c3-2", course: "c3", order: 2, title: "3분 마음 챙김 — 호흡 세기", instructor: "협회 교육위원", duration: "8분", url: "",
        summary: "호흡을 하나부터 열까지 세며 생각을 알아차리고 다시 호흡으로 돌아오는 연습을 합니다.", material: "교재 메모: 생각이 떠오르면 알아차리고 다시 호흡을 세는 곳으로 돌아옵니다.", materialUrl: "", on: true },
      { id: "L-c3-3", course: "c3", order: 3, title: "자기 전 바디 스캔", instructor: "협회 교육위원", duration: "12분", url: "",
        summary: "누워서 발끝부터 머리까지 몸의 감각을 살피며 긴장을 풀어 주는 안내입니다.", material: "교재 메모: 숨을 내쉴 때 긴장이 남은 부위가 부드러워진다고 상상합니다.", materialUrl: "", on: true },
      { id: "L-c3-4", course: "c3", order: 4, title: "스트레스 완화 명상 지도", instructor: "협회 교육위원", duration: "14분", url: "",
        summary: "수업에서 활용할 수 있는 짧은 명상의 구성과 말투, 안전 안내를 배웁니다.", material: "교재 메모: 목소리는 천천히, 문장은 짧게, 중간에 호흡할 시간을 줍니다.", materialUrl: "", on: true },
      { id: "L-c4-1", course: "c4", order: 1, title: "약식동원과 발효의 과학", instructor: "협회 교육위원", duration: "12분", url: "",
        summary: "음식과 약의 뿌리가 같다는 약식동원과 발효 미생물의 기본을 배웁니다.", material: "교재 메모: K푸드문화지도사(2026-004486 · 농촌진흥청) 등록 자격의 직무 핵심입니다.", materialUrl: "", on: true },
      { id: "L-c4-2", course: "c4", order: 2, title: "전통주와 누룩 이야기 (제211회 굿모닝 수요특강)", instructor: "조영덕", duration: "20분", url: "https://youtu.be/lUN4vsLfcUg",
        summary: "우리 술의 역사와 누룩·발효 과정, 전통주 문화를 쉽게 전하는 특강입니다.", material: "교재 메모: 누룩은 전분을 당으로 바꾸어 발효를 이끄는 우리 술의 출발점입니다.", materialUrl: "", on: true },
      { id: "L-c4-3", course: "c4", order: 3, title: "K-푸드 문화 지도 실습", instructor: "협회 교육위원", duration: "15분", url: "",
        summary: "우리 음식의 철학과 발효 과학을 알기 쉽게 전하는 K-푸드 문화 지도 실습입니다.", material: "교재 메모: 시식·체험과 함께 이야기를 연결하면 문화 지도가 쉬워집니다.", materialUrl: "", on: true }
    ];
  }

  function loadJSON(key, fb) { try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fb : v; } catch (e) { return fb; } }
  function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function loadLectures() { var l = loadJSON(K_LEC, null); if (!Array.isArray(l) || !l.length) { l = defaults(); saveJSON(K_LEC, l); } return l; }
  function saveLectures(l) { saveJSON(K_LEC, l); }
  function who() { var u = MEMBERS && MEMBERS.me ? MEMBERS.me() : null; return u ? u.id : "guest"; }
  function myProgress() { var a = loadJSON(K_PROG, {}); return a[who()] || {}; }
  function saveMyProgress(p) { var a = loadJSON(K_PROG, {}); a[who()] = p; saveJSON(K_PROG, a); }
  function courseName(cid) { var c = COURSES.filter(function (x) { return x.id === cid; })[0]; return c ? t(c.key) : cid; }
  function courseOrder(cid) { for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === cid) return i; return 99; }
  function lecsOf(cid) { return loadLectures().filter(function (l) { return l.course === cid; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function allSorted() { return loadLectures().slice().sort(function (a, b) { return (courseOrder(a.course) - courseOrder(b.course)) || ((a.order || 0) - (b.order || 0)); }); }
  function normalize(list) {
    COURSES.forEach(function (c) {
      list.filter(function (l) { return l.course === c.id; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (l, i) { l.order = i + 1; });
    });
    return list;
  }
  function courseDone(cid, p) { return lecsOf(cid).filter(function (l) { return p[l.id]; }).length; }
  function coursePct(cid, p) { var ls = lecsOf(cid); return ls.length ? Math.round(courseDone(cid, p) / ls.length * 100) : 0; }
  function totalPct(p) { var ls = loadLectures(); return ls.length ? Math.round(ls.filter(function (l) { return p[l.id]; }).length / ls.length * 100) : 0; }

  function ytId(raw) {
    var v = String(raw || "").trim(); if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    var u; try { u = new URL(v); } catch (e) { return ""; }
    var host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, ""); var path = u.pathname || ""; var id = "";
    if (host === "youtu.be") id = path.split("/")[1] || "";
    else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
      if (path === "/watch") id = u.searchParams.get("v") || "";
      else if (path.indexOf("/live/") === 0 || path.indexOf("/shorts/") === 0 || path.indexOf("/embed/") === 0) id = path.split("/")[2] || "";
    }
    return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : "";
  }
  function embedUrl(url) { var id = ytId(url); return id ? "https://www.youtube.com/embed/" + id + "?rel=0&playsinline=1" : ""; }

  var sel = { course: "c1", lec: null };

  function pickResume(cid, p) {
    var ls = lecsOf(cid); if (!ls.length) return null;
    var st = p._last || {}; var last = st[cid];
    if (last && ls.some(function (l) { return l.id === last && !p[last]; })) return last;
    var next = ls.filter(function (l) { return !p[l.id]; })[0];
    if (next) return next.id;
    return (last && ls.some(function (l) { return l.id === last; })) ? last : ls[0].id;
  }

  function speak(txt) {
    if (!window.speechSynthesis) { toast(t("lms.castNo")); return; }
    try { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt); u.lang = "ko-KR"; u.rate = 0.95; window.speechSynthesis.speak(u); } catch (e) {}
  }
  function toast(msg) {
    var el = $("#lmsToast"); if (!el) { el = document.createElement("div"); el.id = "lmsToast"; el.className = "lms-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("is-on"); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove("is-on"); }, 2800);
  }

  /* ─────────────── 메인 렌더 ─────────────── */
  function render() {
    var root = $("#lmsRoot"); if (!root) return;
    var p = myProgress();
    var ls = lecsOf(sel.course);
    if (!sel.lec || !ls.some(function (l) { return l.id === sel.lec; })) sel.lec = pickResume(sel.course, p);
    var cur = ls.filter(function (l) { return l.id === sel.lec; })[0] || null;
    var pct = totalPct(p);
    var u = MEMBERS && MEMBERS.me ? MEMBERS.me() : null;

    var html = '<div class="lms-shell">' +
      '<div class="lms-intro">' +
        '<div class="lms-intro-copy">' +
          '<span class="eyebrow">' + esc(t("lms.eyebrow")) + '</span>' +
          '<h3>' + esc(t("lms.h2")) + '</h3>' +
          '<p>' + esc(t("lms.lead")) + '</p>' +
          (lang() !== "ko" ? '<p class="ko-note">※ ' + esc(t("lms.koNote")) + '</p>' : '') +
        '</div>' +
        '<div class="lms-total">' +
          '<span class="lms-total-k">' + esc(t("lms.total")) + '</span>' +
          '<strong>' + pct + '%</strong>' +
          '<span class="lms-bar"><i style="width:' + pct + '%"></i></span>' +
          '<button type="button" class="btn btn-gold btn-sm" id="lmsResume">▶ ' + esc(t("lms.resume")) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="lms-courses" role="tablist" aria-label="' + esc(t("lms.course")) + '">' +
        COURSES.map(function (c) {
          var cl = lecsOf(c.id); var dn = cl.filter(function (l) { return p[l.id]; }).length; var cp = coursePct(c.id, p);
          return '<button type="button" role="tab" aria-selected="' + (sel.course === c.id ? 'true' : 'false') + '" class="lms-course-chip' + (sel.course === c.id ? ' is-active' : '') + '" data-lms-course="' + c.id + '">' +
            '<span class="lcc-name">' + esc(t(c.key)) + '</span>' +
            '<span class="lcc-meta">' + dn + '/' + cl.length + ' · ' + cp + '%</span>' +
            '<span class="lms-bar lms-bar--sm"><i style="width:' + cp + '%"></i></span></button>';
        }).join('') +
      '</div>' +
      '<div class="lms-pay" role="note">' +
        '<div class="lms-pay-copy">' +
          '<strong>💳 ' + esc(t("lms.pay.title")) + '</strong>' +
          '<p>' + esc(t("lms.pay.note")) + '</p>' +
        '</div>' +
        '<a class="btn btn-jjpay btn-sm" href="' + esc(jjUrl(sel.course)) + '" target="_blank" rel="noopener">' + esc(JJ_COURSE[sel.course] ? t("lms.pay.btn") : t("lms.pay.allBtn")) + '</a>' +
      '</div>' +
      '<div class="lms-grid">' +
        '<aside class="lms-side" aria-label="' + esc(t("lms.lessons")) + '">' +
          '<h4>' + esc(courseName(sel.course)) + ' · ' + esc(t("lms.lessons")) + '</h4>' +
          '<ol class="lms-list">' +
            (ls.length ? ls.map(function (l) {
              var done = !!p[l.id];
              return '<li><button type="button" class="lms-item' + (l.id === sel.lec ? ' is-active' : '') + (done ? ' is-done' : '') + '" data-lms-lec="' + esc(l.id) + '">' +
                '<span class="li-no">' + (done ? '✓' : (l.order || '')) + '</span>' +
                '<span class="li-body"><strong>' + esc(l.title) + '</strong><small>' + esc(l.instructor || '') + ' · ' + esc(l.duration || '') + ' · ' + (l.url ? esc(t("lms.mode.video")) : esc(t("lms.mode.slide"))) + '</small></span></button></li>';
            }).join('') : '<li class="lms-empty">' + esc(t("lms.admin.empty")) + '</li>') +
          '</ol>' +
        '</aside>' +
        '<section class="lms-main">' + (cur ? playerHtml(cur, ls, p) : '<p class="lms-empty">' + esc(t("lms.admin.empty")) + '</p>') + '</section>' +
      '</div>' +
      certAreaHtml(p, u) +
    '</div>';

    root.innerHTML = html;
    bind();
  }

  function playerHtml(l, ls, p) {
    var idx = ls.indexOf(l); var done = !!p[l.id]; var cp = coursePct(sel.course, p);
    var id = ytId(l.url); var hasVid = !!id;
    var media = hasVid
      ? '<div class="lms-player-video"><iframe src="' + esc(embedUrl(l.url)) + '" title="' + esc(l.title) + '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
      : '<div class="lms-player-slide"><span class="lps-kicker">' + esc(t("lms.fallback.kicker")) + '</span><strong>' + esc(l.title) + '</strong><p>' + esc(l.summary || '') + '</p>' +
        '<button type="button" class="btn btn-sm btn-outline lms-speak" id="lmsSpeak">' + esc(t("lms.speak")) + '</button></div>';
    var mat = (l.material || l.materialUrl)
      ? '<details class="lms-material"><summary>' + esc(t("lms.material")) + '</summary>' + (l.material ? '<p>' + esc(l.material) + '</p>' : '') +
        (l.materialUrl ? '<p><a class="btn btn-sm btn-outline" href="' + esc(l.materialUrl) + '" target="_blank" rel="noopener">' + esc(t("lms.materialLink")) + '</a></p>' : '') + '</details>'
      : '';
    return '<article class="lms-player">' +
      '<header class="lms-player-head"><div>' +
        '<span class="lms-tag">' + esc((l.order || idx + 1) + " · " + t("lms.lesson")) + ' · ' + esc(hasVid ? t("lms.mode.video") : t("lms.mode.slide")) + '</span>' +
        '<h4>' + esc(l.title) + '</h4>' +
        '<p class="lms-meta">' + esc(t("lms.instructor")) + ' <b>' + esc(l.instructor || '-') + '</b> · ' + esc(t("lms.duration")) + ' <b>' + esc(l.duration || '-') + '</b></p>' +
      '</div><span class="lms-pill' + (done ? ' is-done' : '') + '">' + esc(done ? t("lms.completed") : t("lms.notDone")) + '</span></header>' +
      '<div class="lms-course-pct"><span>' + esc(courseName(sel.course)) + ' · ' + esc(t("lms.pct")) + ' <b>' + cp + '%</b> (' + courseDone(sel.course, p) + '/' + ls.length + ')</span>' +
      '<span class="lms-bar"><i style="width:' + cp + '%"></i></span></div>' +
      media + mat +
      '<div class="lms-actions">' +
        '<button type="button" class="btn ' + (done ? 'btn-outline' : 'btn-primary') + '" id="lmsComplete">' + esc(done ? t("lms.completed") : t("lms.complete")) + '</button>' +
        (idx < ls.length - 1
          ? '<button type="button" class="btn btn-gold" id="lmsNext">' + esc(t("lms.next")) + '</button>'
          : '<span class="lms-hint">' + esc(t("lms.last")) + '</span>') +
        (hasVid ? '<button type="button" class="btn btn-outline" id="lmsCast">' + esc(t("lms.cast")) + '</button>' : '<span class="lms-hint">' + esc(t("lms.castNo")) + '</span>') +
      '</div>' +
      '<p class="lms-hint">' + esc(t("lms.saved")) + '</p>' +
      '</article>';
  }

  function certAreaHtml(p, u) {
    var all = loadLectures(); var allDone = all.length && all.every(function (l) { return p[l.id]; });
    var certs = loadJSON(K_CERT, []).filter(function (c) { return c.userId === (u ? u.id : "guest"); });
    var cards = COURSES.map(function (c) {
      var ls = lecsOf(c.id); var dn = courseDone(c.id, p); var ok = ls.length && dn === ls.length;
      var mine = certs.filter(function (x) { return x.kind === c.id; })[0];
      return '<div class="lms-cert-card' + (ok ? ' is-ready' : '') + '">' +
        '<strong>' + esc(t("lms.cert.course", { name: courseName(c.id) })) + '</strong>' +
        '<span class="lms-hint">' + (ok ? dn + '/' + ls.length + ' · ' + esc(t("lms.done")) + ' ✓' : esc(t("lms.cert.need", { n: ls.length - dn }))) + '</span>' +
        (ok ? '<button type="button" class="btn btn-sm btn-gold" data-lms-cert="' + c.id + '">' + esc(mine ? t("lms.cert.view") : t("lms.cert.issue")) + '</button>' : '') +
      '</div>';
    }).join('');
    var allCard = '<div class="lms-cert-card lms-cert-card--all' + (allDone ? ' is-ready' : '') + '">' +
      '<strong>' + esc(t("lms.cert.all", { n: all.length })) + '</strong>' +
      '<span class="lms-hint">' + esc(allDone ? all.length + '/' + all.length + ' · ' + t("lms.done") + ' ✓' : t("lms.cert.need", { n: all.filter(function (l) { return !p[l.id]; }).length })) + '</span>' +
      (allDone ? '<button type="button" class="btn btn-sm btn-gold" data-lms-cert="all">' + esc(t("lms.cert.issue")) + '</button>' : '') +
    '</div>';
    var saved = certs.length ? '<div class="lms-saved"><h4>' + esc(t("lms.cert.saved")) + '</h4>' +
      certs.map(function (c) {
        return '<div class="lms-saved-row"><span><b>' + esc(c.certNo) + '</b> · ' + esc(c.name) + ' · ' + esc(c.courseName) + ' · ' + esc(c.date) + '</span>' +
          '<button type="button" class="btn btn-xs btn-outline" data-lms-cert-view="' + esc(c.id) + '">' + esc(t("lms.cert.view")) + '</button></div>';
      }).join('') + '</div>' : '';
    return '<section class="lms-certs"><div class="lms-certs-head"><h4>' + esc(t("lms.cert.h")) + '</h4><p class="lms-hint">' + esc(t("lms.cert.lead")) + '</p></div>' +
      '<div class="lms-cert-grid">' + allCard + cards + '</div>' + saved + '</section>';
  }

  function bind() {
    var root = $("#lmsRoot"); if (!root) return;
    qsa("[data-lms-course]", root).forEach(function (b) {
      b.addEventListener("click", function () { sel.course = b.getAttribute("data-lms-course"); sel.lec = null; render(); });
    });
    qsa("[data-lms-lec]", root).forEach(function (b) {
      b.addEventListener("click", function () { sel.lec = b.getAttribute("data-lms-lec"); remember(); render(); });
    });
    var rb = $("#lmsResume", root);
    if (rb) rb.addEventListener("click", function () {
      var p = myProgress();
      // 아직 하지 않은 과정 → 그 과정의 이어볼 차시
      var target = COURSES.filter(function (c) { return coursePct(c.id, p) < 100; })[0] || COURSES[0];
      sel.course = target.id; sel.lec = pickResume(target.id, p);
      p._last = p._last || {}; p._last[sel.course] = sel.lec; saveMyProgress(p); render();
      var el = $("#lmsRoot"); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    var cur = lecsOf(sel.course).filter(function (l) { return l.id === sel.lec; })[0];
    var cb = $("#lmsComplete", root);
    if (cb && cur) cb.addEventListener("click", function () {
      var p = myProgress(); var was = !!p[cur.id]; p[cur.id] = !was;
      p._last = p._last || {}; p._last[sel.course] = cur.id;
      saveMyProgress(p); render();
      toast(was ? t("lms.done") + " 해제" : t("lms.done") + " ✓ · " + courseName(sel.course) + " " + coursePct(sel.course, p) + "%");
    });
    var nb = $("#lmsNext", root);
    if (nb && cur) nb.addEventListener("click", function () {
      var ls = lecsOf(sel.course); var i = -1; for (var k = 0; k < ls.length; k++) if (ls[k].id === cur.id) i = k;
      if (i >= 0 && i < ls.length - 1) { sel.lec = ls[i + 1].id; remember(); render(); }
    });
    var sb = $("#lmsSpeak", root);
    if (sb && cur) sb.addEventListener("click", function () { speak(cur.title + ". " + (cur.summary || "") + " " + (cur.material || "")); });
    var cast = $("#lmsCast", root);
    if (cast && cur) cast.addEventListener("click", function () { castLecture(cur); });
    qsa("[data-lms-cert]", root).forEach(function (b) { b.addEventListener("click", function () { openCert(b.getAttribute("data-lms-cert")); }); });
    qsa("[data-lms-cert-view]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = loadJSON(K_CERT, []).filter(function (x) { return x.id === b.getAttribute("data-lms-cert-view"); })[0];
        if (c) showCertModal(c);
      });
    });
  }

  function remember(lecId) {
    var p = myProgress(); p._last = p._last || {}; if (lecId) p._last[sel.course] = lecId; else if (sel.lec) p._last[sel.course] = sel.lec;
    saveMyProgress(p);
  }

  function castLecture(l) {
    var id = ytId(l.url);
    if (!id) { toast(t("lms.castNo")); return; }
    var input = $("#theaterUrl"), form = $("#theaterUrlForm");
    if (!input || !form) { toast(t("lms.castNo")); return; }
    input.value = l.url;
    try { form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); } catch (e) {}
    toast(t("lms.castOk"));
    var screen = $("#theaterScreen"); if (screen && screen.scrollIntoView) screen.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ─────────────── 수료증 모달 ─────────────── */
  function certHtml(c) {
    return '<div class="lms-cert-sheet" id="lmsCertSheet">' +
      '<div class="lcs-frame">' +
        '<div class="lcs-org">대한스포츠문화교육협회</div>' +
        '<div class="lcs-org-en">KOREA SPORTS · CULTURE &amp; EDUCATION ASSOCIATION</div>' +
        '<h3 class="lcs-title">수료증</h3>' +
        '<div class="lcs-sub">CERTIFICATE OF COMPLETION</div>' +
        '<p class="lcs-body">' + t("lms.cert.body", { course: esc(c.courseName), n: c.n }) + '</p>' +
        '<table class="lcs-table"><tbody>' +
          '<tr><th>' + esc(t("lms.cert.f.name")) + '</th><td><strong>' + esc(c.name) + '</strong></td><th>' + esc(t("lms.cert.f.course")) + '</th><td>' + esc(c.courseName) + ' (' + c.n + ')' + '</td></tr>' +
          '<tr><th>' + esc(t("lms.cert.f.date")) + '</th><td>' + esc(c.date) + '</td><th>' + esc(t("lms.cert.f.no")) + '</th><td>' + esc(c.certNo) + '</td></tr>' +
          '<tr><th>' + esc(t("lms.cert.f.issuer")) + '</th><td colspan="3">' + esc(t("lms.cert.issuer")) + '</td></tr>' +
        '</tbody></table>' +
        '<div class="lcs-sign"><span>대한스포츠문화교육협회</span><em>대표 조영덕</em></div>' +
        '<p class="lcs-disc">' + esc(t("lms.cert.disc")) + '</p>' +
      '</div>' +
    '</div>';
  }

  function ensureCertModal() {
    var m = $("#lmsCertModal");
    if (!m) {
      m = document.createElement("div"); m.id = "lmsCertModal"; m.className = "lms-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.hidden = true;
      m.innerHTML = '<div class="lms-modal-backdrop" data-lms-modal-close></div><div class="lms-modal-panel lms-modal-panel--cert" role="document">' +
        '<div class="lms-modal-head"><h3 id="lmsCertModalTitle">' + esc(t("lms.cert.h")) + '</h3><button type="button" class="lms-modal-x" data-lms-modal-close aria-label="' + esc(t("lms.cert.close")) + '">✕</button></div>' +
        '<div class="lms-modal-body" id="lmsCertModalBody"></div>' +
        '<div class="lms-modal-foot no-print" id="lmsCertModalFoot"></div></div>';
      document.body.appendChild(m);
      m.addEventListener("click", function (e) {
        if (e.target.closest("[data-lms-modal-close]")) closeCertModal();
        if (e.target.closest("#lmsCertPrint")) doPrint();
      });
    }
    return m;
  }

  function doPrint() {
    document.body.classList.add("lms-cert-print");
    var cleanup = function () { document.body.classList.remove("lms-cert-print"); window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }

  function closeCertModal() {
    var m = $("#lmsCertModal"); if (m) m.hidden = true;
    document.body.classList.remove("lms-modal-open", "lms-cert-print");
  }

  function showCertModal(cert) {
    var m = ensureCertModal();
    $("#lmsCertModalTitle").textContent = t("lms.cert.h");
    $("#lmsCertModalBody").innerHTML = '<div class="lms-cert-preview" id="lmsCertPreview">' + certHtml(cert) + '</div>';
    $("#lmsCertModalFoot").innerHTML = '<span class="lms-hint">' + esc(t("lms.cert.printNote")) + '</span>' +
      '<div class="lms-modal-actions"><button type="button" class="btn btn-primary" id="lmsCertPrint">' + esc(t("lms.cert.print")) + '</button>' +
      '<button type="button" class="btn btn-outline" data-lms-modal-close>' + esc(t("lms.cert.close")) + '</button></div>';
    m.hidden = false; document.body.classList.add("lms-modal-open");
  }

  function nextCertNo() {
    var d = new Date(); var day = d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
    var n = loadJSON(K_CERT, []).length + 1;
    return "DSE-LMS-" + day + "-" + String(n).padStart(4, "0");
  }
  function today() { var d = new Date(); return d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2); }

  function openCert(kind) {
    var m = ensureCertModal();
    var u = MEMBERS && MEMBERS.me ? MEMBERS.me() : null;
    $("#lmsCertModalTitle").textContent = kind === "all" ? t("lms.cert.all", { n: loadLectures().length }) : t("lms.cert.course", { name: courseName(kind) });
    $("#lmsCertModalBody").innerHTML =
      '<div class="lms-cert-form"><div class="lms-field"><label for="lmsCertName">' + esc(t("lms.cert.name")) + '</label>' +
      '<input id="lmsCertName" type="text" value="' + esc(u ? u.name : "") + '" placeholder="' + esc(t("lms.cert.namePh")) + '" maxlength="40"></div>' +
      '<p class="lms-hint">' + esc(t("lms.cert.lead")) + '</p>' +
      '<p class="lms-err" id="lmsCertErr" role="alert"></p></div>';
    $("#lmsCertModalFoot").innerHTML = '<div class="lms-modal-actions"><button type="button" class="btn btn-gold" id="lmsCertMake">' + esc(t("lms.cert.submit")) + '</button>' +
      '<button type="button" class="btn btn-outline" data-lms-modal-close>' + esc(t("lms.cert.close")) + '</button></div>';
    m.hidden = false; document.body.classList.add("lms-modal-open");
    var make = $("#lmsCertMake");
    make.addEventListener("click", function () {
      var name = ($("#lmsCertName").value || "").trim();
      if (!name) { $("#lmsCertErr").textContent = t("lms.cert.noName"); return; }
      var p = myProgress();
      var ls = kind === "all" ? loadLectures() : lecsOf(kind);
      if (!ls.length || !ls.every(function (l) { return p[l.id]; })) { $("#lmsCertErr").textContent = t("lms.cert.need", { n: ls.filter(function (l) { return !p[l.id]; }).length }); return; }
      var cert = {
        id: "C-" + Date.now().toString(36).toUpperCase(), certNo: nextCertNo(), userId: u ? u.id : "guest", name: name, kind: kind,
        courseName: kind === "all" ? t("lms.cert.allName") : courseName(kind),
        n: ls.length, date: today(), createdAt: new Date().toISOString()
      };
      var all = loadJSON(K_CERT, []); all.unshift(cert); saveJSON(K_CERT, all);
      showCertModal(cert); toast(t("lms.cert.issued", { no: cert.certNo })); render();
    });
  }

  /* ─────────────── 강의·영상 관리 (관리자 데모) ─────────────── */
  var adm = { editId: "" };

  function adminDemoOn() { try { return sessionStorage.getItem(K_ADMIN) === "1"; } catch (e) { return false; } }

  function ensureAdminModal() {
    var m = $("#lmsAdminModal");
    if (!m) {
      m = document.createElement("div"); m.id = "lmsAdminModal"; m.className = "lms-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.hidden = true;
      m.innerHTML = '<div class="lms-modal-backdrop" data-lms-modal-close></div><div class="lms-modal-panel lms-modal-panel--admin" role="document">' +
        '<div class="lms-modal-head"><h3>' + esc(t("lms.admin.title")) + '</h3><button type="button" class="lms-modal-x" data-lms-modal-close aria-label="' + esc(t("lms.admin.close")) + '">✕</button></div>' +
        '<div class="lms-modal-body" id="lmsAdminBody"></div></div>';
      document.body.appendChild(m);
      m.addEventListener("click", function (e) {
        if (e.target.closest("[data-lms-modal-close]")) { m.hidden = true; document.body.classList.remove("lms-modal-open"); }
      });
    }
    return m;
  }

  function openAdmin() {
    var m = ensureAdminModal();
    m.hidden = false; document.body.classList.add("lms-modal-open");
    renderAdmin();
  }

  function renderAdmin() {
    var body = $("#lmsAdminBody"); if (!body) return;
    if (!adminDemoOn()) {
      body.innerHTML = '<div class="lms-admin-demo"><p>' + esc(t("lms.admin.demo")) + '</p><button type="button" class="btn btn-primary" id="lmsAdminDemoBtn">' + esc(t("lms.admin.demoBtn")) + '</button></div>';
      $("#lmsAdminDemoBtn").addEventListener("click", function () { try { sessionStorage.setItem(K_ADMIN, "1"); } catch (e) {} renderAdmin(); });
      return;
    }
    var list = allSorted();
    var rows = list.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(courseName(l.course)) + '</td><td>' + esc(l.order || '') + '</td>' +
        '<td><strong>' + esc(l.title) + '</strong><br><span class="lms-hint">' + esc(l.instructor || '') + ' · ' + esc(l.duration || '') + '</span></td>' +
        '<td>' + (l.url ? '<span class="lms-pill is-done">' + esc(t("lms.mode.video")) + ' · ' + esc(ytId(l.url) || '?') + '</span>' : '<span class="lms-pill">' + esc(t("lms.mode.slide")) + '</span>') + '</td>' +
        '<td class="lms-admin-acts">' +
          '<button type="button" class="btn btn-xs btn-outline" data-lms-up="' + esc(l.id) + '" aria-label="up">↑</button>' +
          '<button type="button" class="btn btn-xs btn-outline" data-lms-down="' + esc(l.id) + '" aria-label="down">↓</button>' +
          '<button type="button" class="btn btn-xs ' + (l.on !== false ? 'btn-primary' : 'btn-outline') + '" data-lms-on="' + esc(l.id) + '">' + (l.on !== false ? 'ON' : 'OFF') + '</button>' +
          '<button type="button" class="btn btn-xs btn-outline" data-lms-edit="' + esc(l.id) + '">' + esc(t("lms.admin.edit")) + '</button>' +
          '<button type="button" class="btn btn-xs btn-outline" data-lms-del="' + esc(l.id) + '">' + esc(t("lms.admin.del")) + '</button>' +
        '</td></tr>';
    }).join('');
    body.innerHTML = '<p class="lms-hint">' + esc(t("lms.admin.lead")) + '</p>' +
      '<div class="lms-admin-table-wrap"><table class="lms-admin-table"><thead><tr><th>#</th><th>' + esc(t("lms.admin.course")) + '</th><th>' + esc(t("lms.admin.colOrder")) + '</th><th>' + esc(t("lms.admin.colTitle")) + '</th><th>' + esc(t("lms.admin.colUrl")) + '</th><th>' + esc(t("lms.admin.colAct")) + '</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6">' + esc(t("lms.admin.empty")) + '</td></tr>') + '</tbody></table></div>' +
      '<div class="lms-admin-form"><h4 id="lmsFormTitle">' + esc(t("lms.admin.add")) + '</h4>' +
      '<div class="lms-form-grid">' +
        '<div class="lms-field"><label for="lmsFCourse">' + esc(t("lms.admin.course")) + '</label><select id="lmsFCourse">' + COURSES.map(function (c) { return '<option value="' + c.id + '">' + esc(t(c.key)) + '</option>'; }).join('') + '</select></div>' +
        '<div class="lms-field"><label for="lmsFOrder">' + esc(t("lms.admin.order")) + '</label><input id="lmsFOrder" type="number" min="1" value="1"></div>' +
        '<div class="lms-field lms-field--wide"><label for="lmsFTitle">' + esc(t("lms.admin.labelTitle")) + '</label><input id="lmsFTitle"></div>' +
        '<div class="lms-field"><label for="lmsFInstructor">' + esc(t("lms.admin.instructor")) + '</label><input id="lmsFInstructor"></div>' +
        '<div class="lms-field"><label for="lmsFDuration">' + esc(t("lms.admin.duration")) + '</label><input id="lmsFDuration" placeholder="12분"></div>' +
        '<div class="lms-field lms-field--wide"><label for="lmsFUrl">' + esc(t("lms.admin.url")) + '</label><input id="lmsFUrl" placeholder="https://youtu.be/..."><small class="lms-hint" id="lmsFYtHint"></small></div>' +
        '<div class="lms-field lms-field--wide"><label for="lmsFSummary">' + esc(t("lms.admin.summary")) + '</label><input id="lmsFSummary"></div>' +
        '<div class="lms-field lms-field--wide"><label for="lmsFMaterial">' + esc(t("lms.admin.material")) + '</label><input id="lmsFMaterial"></div>' +
        '<div class="lms-field"><label for="lmsFMaterialUrl">' + esc(t("lms.admin.materialUrl")) + '</label><input id="lmsFMaterialUrl" placeholder="https://..."></div>' +
        '<div class="lms-field"><label class="lms-check"><input type="checkbox" id="lmsFOn" checked> ' + esc(t("lms.admin.on")) + '</label></div>' +
      '</div>' +
      '<div class="lms-actions"><button type="button" class="btn btn-primary" id="lmsSave">' + esc(t("lms.admin.save")) + '</button>' +
      '<button type="button" class="btn btn-outline" id="lmsReset">' + esc(t("lms.admin.reset")) + '</button>' +
      '<span class="lms-err" id="lmsFErr" role="alert"></span></div></div>';

    var form = body;
    qsa("[data-lms-edit]", form).forEach(function (b) { b.addEventListener("click", function () { fillForm(b.getAttribute("data-lms-edit")); }); });
    qsa("[data-lms-del]", form).forEach(function (b) { b.addEventListener("click", function () {
      var id = b.getAttribute("data-lms-del");
      if (!window.confirm(t("lms.admin.confirmDel"))) return;
      saveLectures(normalize(loadLectures().filter(function (l) { return l.id !== id; })));
      toast(t("lms.admin.deleted")); renderAdmin(); render();
    }); });
    qsa("[data-lms-on]", form).forEach(function (b) { b.addEventListener("click", function () {
      var list = loadLectures(); var x = list.filter(function (l) { return l.id === b.getAttribute("data-lms-on"); })[0];
      if (x) { x.on = x.on === false; saveLectures(list); renderAdmin(); }
    }); });
    qsa("[data-lms-up]", form).forEach(function (b) { b.addEventListener("click", function () { move(b.getAttribute("data-lms-up"), -1); }); });
    qsa("[data-lms-down]", form).forEach(function (b) { b.addEventListener("click", function () { move(b.getAttribute("data-lms-down"), 1); }); });
    var urlInput = $("#lmsFUrl", form), hint = $("#lmsFYtHint", form);
    urlInput.addEventListener("input", function () {
      var v = urlInput.value.trim(); if (!v) { hint.textContent = ""; hint.className = "lms-hint"; return; }
      var id = ytId(v); hint.textContent = id ? t("lms.admin.ytOk", { id: id }) : t("lms.admin.ytNo"); hint.className = "lms-hint " + (id ? "is-ok" : "is-err");
    });
    $("#lmsReset", form).addEventListener("click", function () { clearForm(); });
    $("#lmsSave", form).addEventListener("click", function () {
      var title = $("#lmsFTitle").value.trim(); if (!title) { $("#lmsFErr").textContent = t("lms.admin.needTitle"); return; }
      var list = loadLectures(); var x = adm.editId ? list.filter(function (l) { return l.id === adm.editId; })[0] : null; var isNew = !x;
      if (!x) { x = { id: "L-" + Date.now().toString(36).toUpperCase() }; list.push(x); }
      x.course = $("#lmsFCourse").value; x.order = Number($("#lmsFOrder").value) || 1; x.title = title; x.instructor = $("#lmsFInstructor").value.trim();
      x.duration = $("#lmsFDuration").value.trim(); x.url = $("#lmsFUrl").value.trim(); x.summary = $("#lmsFSummary").value.trim();
      x.material = $("#lmsFMaterial").value.trim(); x.materialUrl = $("#lmsFMaterialUrl").value.trim(); x.on = $("#lmsFOn").checked;
      saveLectures(normalize(list));
      toast(t("lms.admin.saved")); clearForm(); renderAdmin(); render();
    });
  }

  function fillForm(id) {
    var x = loadLectures().filter(function (l) { return l.id === id; })[0]; if (!x) return;
    adm.editId = id;
    var f = $("#lmsAdminModal");
    $("#lmsFormTitle").textContent = t("lms.admin.edit") + " — " + x.id;
    $("#lmsFCourse").value = x.course; $("#lmsFOrder").value = x.order || 1; $("#lmsFTitle").value = x.title || ""; $("#lmsFInstructor").value = x.instructor || "";
    $("#lmsFDuration").value = x.duration || ""; $("#lmsFUrl").value = x.url || ""; $("#lmsFSummary").value = x.summary || "";
    $("#lmsFMaterial").value = x.material || ""; $("#lmsFMaterialUrl").value = x.materialUrl || ""; $("#lmsFOn").checked = x.on !== false;
    var hint = $("#lmsFYtHint"); var yid = ytId(x.url); hint.textContent = x.url ? (yid ? t("lms.admin.ytOk", { id: yid }) : t("lms.admin.ytNo")) : ""; hint.className = "lms-hint " + (yid ? "is-ok" : "is-err");
    $("#lmsFErr").textContent = "";
    if (f && f.scrollTo) { var p = $("#lmsAdminModal .lms-modal-body"); if (p) p.scrollTop = p.scrollHeight; }
  }
  function clearForm() {
    adm.editId = "";
    var f = $("#lmsAdminModal"); if (!f) return;
    $("#lmsFormTitle").textContent = t("lms.admin.add");
    $("#lmsFOrder").value = 1; $("#lmsFTitle").value = ""; $("#lmsFInstructor").value = ""; $("#lmsFDuration").value = ""; $("#lmsFUrl").value = "";
    $("#lmsFSummary").value = ""; $("#lmsFMaterial").value = ""; $("#lmsFMaterialUrl").value = ""; $("#lmsFOn").checked = true;
    var hint = $("#lmsFYtHint"); if (hint) hint.textContent = ""; var err = $("#lmsFErr"); if (err) err.textContent = "";
  }
  function move(id, dir) {
    var list = loadLectures(); var x = list.filter(function (l) { return l.id === id; })[0]; if (!x) return;
    var sib = list.filter(function (l) { return l.course === x.course; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var i = sib.indexOf(x); var j = i + dir; if (j < 0 || j >= sib.length) return;
    var tmp = x.order; x.order = sib[j].order; sib[j].order = tmp;
    saveLectures(normalize(list)); renderAdmin(); render();
  }

  /* ─────────────── 초기화 ─────────────── */
  function init() {
    render();
    document.addEventListener("dse:langchange", function () { render(); if (!$("#lmsAdminModal") || !$("#lmsAdminModal").hidden) renderAdmin(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.DSE_LMS = { render: render, openAdmin: openAdmin, openCert: openCert, lectures: loadLectures, saveLectures: saveLectures };
})();
