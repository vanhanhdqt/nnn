# SECURITY WORKBENCH --- Nền tảng xây công cụ bảo mật & dịch vụ kiểm tra bảo mật

**Phiên bản tài liệu:** 1.0\
**Ngày:** 02/12/2026\
**Định hướng:** Xây dựng một nền tảng hợp nhất để phát triển, vận hành
các công cụ bảo mật và cung cấp dịch vụ đánh giá bảo mật cho cá nhân,
đội phát triển phần mềm và doanh nghiệp.

------------------------------------------------------------------------

## 1. Tầm nhìn sản phẩm

Security Workbench không chỉ là một website chạy vài lệnh quét. Đây là
một nền tảng gồm hai nhánh kinh doanh bổ trợ nhau:

1.  **Security Tools Platform:** Bộ công cụ bảo mật tự phục vụ, có thể
    dùng miễn phí hoặc trả phí.
2.  **Security Assessment Service:** Dịch vụ kiểm tra bảo mật có phạm
    vi, sự cho phép, bằng chứng, báo cáo và quy trình khắc phục rõ ràng.

Mục tiêu là giúp khách hàng trả lời được bốn câu hỏi:

-   Hệ thống/tệp của tôi có rủi ro gì?
-   Rủi ro nào cần xử lý trước?
-   Tôi có bằng chứng gì để xác minh?
-   Làm thế nào để khắc phục và kiểm tra lại?

### Nguyên tắc cốt lõi

-   **Authorized by design:** Chỉ kiểm tra tài sản do khách hàng sở hữu
    hoặc có văn bản/ủy quyền hợp lệ.
-   **Safe defaults:** Mặc định chỉ chạy kiểm tra thụ động, giới hạn tốc
    độ và không phá hoại.
-   **Evidence first:** Mọi phát hiện quan trọng phải có bằng chứng,
    thời điểm, phạm vi và cách tái kiểm tra.
-   **Human review:** Kết quả tự động có thể sai; báo cáo dịch vụ phải
    được chuyên gia rà soát.
-   **Privacy by design:** Thu thập tối thiểu, mã hóa dữ liệu, giới hạn
    thời gian lưu trữ.
-   **No false promises:** Không tuyên bố "an toàn tuyệt đối" hoặc
    "không thể bị hack".

------------------------------------------------------------------------

## 2. Khách hàng mục tiêu

  -----------------------------------------------------------------------
  Nhóm                    Vấn đề                  Giá trị cung cấp
  ----------------------- ----------------------- -----------------------
  Freelancer / lập trình  Muốn kiểm tra code và   Công cụ tự kiểm tra,
  viên                    cấu hình trước khi bàn  báo cáo dễ hiểu
                          giao                    

  Công ty phần mềm nhỏ    Không có đội AppSec     Quét định kỳ, rà soát
                          riêng                   API, tư vấn khắc phục

  Doanh nghiệp vừa        Có website, máy chủ, dữ Đánh giá bảo mật theo
                          liệu khách hàng         phạm vi và báo cáo ưu
                                                  tiên

  Đơn vị tư vấn / IT      Cần công cụ hỗ trợ công Workspace nhiều khách
                          việc                    hàng, quản lý dự án và
                                                  bằng chứng

  Chủ website / cửa hàng  Lo ngại cấu hình sai,   Kiểm tra cấu hình công
  trực tuyến              rò rỉ dữ liệu           khai và hướng dẫn khắc
                                                  phục
  -----------------------------------------------------------------------

Không nên bắt đầu bằng cách bán cho tất cả các nhóm. MVP nên tập trung
vào **công ty phần mềm nhỏ và doanh nghiệp có website/API**, vì nhu cầu
kiểm tra có thể lặp lại.

------------------------------------------------------------------------

## 3. Kiến trúc sản phẩm tổng thể

``` text
                         SECURITY WORKBENCH
                                  |
          +-----------------------+-----------------------+
          |                                               |
   SECURITY TOOLS                                  SECURITY SERVICES
          |                                               |
  +-------+--------+                              +-------+--------+
  |                |                              |                |
File Security   App/API Checks                 Assessment       Retest
  |                |                              |                |
  +-------+--------+                              +-------+--------+
          |                                               |
          +-------------------+---------------------------+
                              |
                       CORE PLATFORM
                              |
       +----------+-----------+-----------+----------+
       |          |           |           |          |
    Identity   Asset       Scan Job    Findings   Reports
    & Access   Inventory   Scheduler   & Risk     & Evidence
       |          |           |           |          |
       +----------+-----------+-----------+----------+
                              |
                    Audit / Billing / Support
```

### Các thành phần chính

1.  **Web Portal:** Giao diện khách hàng, chuyên gia và quản trị viên.
2.  **API Gateway:** Xác thực, phân quyền, giới hạn tốc độ và kiểm tra
    đầu vào.
3.  **Job Orchestrator:** Tạo, xếp hàng, điều phối và theo dõi tác vụ
    kiểm tra.
4.  **Isolated Workers:** Chạy từng loại công cụ trong môi trường cô
    lập.
5.  **Rules & Signatures:** Bộ quy tắc phát hiện rủi ro, có phiên bản.
6.  **Findings Engine:** Chuẩn hóa phát hiện, mức độ nghiêm trọng và
    trạng thái.
7.  **Evidence Store:** Lưu bằng chứng đã làm sạch, mã hóa và kiểm soát
    truy cập.
8.  **Report Generator:** Sinh báo cáo PDF/HTML/Markdown.
9.  **Audit Log:** Nhật ký bất biến hoặc chống sửa đổi cho thao tác quan
    trọng.
10. **Billing & Subscription:** Gói miễn phí, thuê bao và dịch vụ theo
    dự án.

------------------------------------------------------------------------

## 4. Danh mục công cụ bảo mật

### 4.1 File Security Analyzer --- phân tích an toàn tệp

Đây là module phù hợp để xây dựng đầu tiên vì có thể cung cấp giá trị mà
không cần quét hệ thống bên ngoài.

**Định dạng hỗ trợ theo từng giai đoạn:** - Giai đoạn đầu: PDF, DOCX,
XLSX, PPTX, TXT, Markdown, CSV. - Giai đoạn sau: ZIP và các định dạng
lưu trữ; chỉ xử lý trong sandbox có giới hạn. - Không thực thi macro,
script, embedded object hay tệp đính kèm.

**Các phép kiểm tra:** - Loại tệp thực tế so với phần mở rộng. - Kích
thước, số trang/sheet, cấu trúc và metadata. - Tệp có mật khẩu/mã hóa
hay không. - Liên kết URL được nhúng; chỉ trích xuất và phân tích chuỗi,
không tự truy cập. - Macro hoặc nội dung chủ động trong Office; phát
hiện và báo cáo, không thực thi. - JavaScript/action/embedded file trong
PDF; phát hiện theo bộ phân tích an toàn. - Dấu hiệu dữ liệu nhạy cảm:
email, số điện thoại, mã định danh theo mẫu do khách hàng cấu hình. -
Metadata có thể làm lộ tên tác giả, tên máy, đường dẫn nội bộ. - Hash
SHA-256 để nhận diện tệp trùng lặp và đối chiếu.

**Kết quả:** - Điểm rủi ro và mức độ: Informational, Low, Medium, High,
Critical. - Danh sách phát hiện, vị trí, bằng chứng đã che dữ liệu nhạy
cảm. - Khuyến nghị xử lý. - Báo cáo tải xuống và lịch sử quét.

**Giới hạn an toàn:** - Không mở hoặc chạy nội dung chủ động. - Không
gửi tệp khách hàng sang dịch vụ bên thứ ba nếu chưa có đồng ý rõ ràng. -
Quét trong container/worker tách biệt, không có quyền truy cập mạng mặc
định. - Giới hạn dung lượng, thời gian, bộ nhớ, số lượng file giải nén
và độ sâu thư mục. - Xóa tệp theo chính sách lưu trữ; hỗ trợ xóa ngay
theo yêu cầu.

### 4.2 Website Security Posture Checker

Mục tiêu MVP: kiểm tra cấu hình công khai, không khai thác lỗ hổng.

**Kiểm tra thụ động / an toàn:** - HTTPS và chứng thư TLS. - HTTP
security headers. - Cookie flags: Secure, HttpOnly, SameSite. - Chuyển
hướng HTTP sang HTTPS. - Lộ thông tin phiên bản không cần thiết trong
response headers. - DNS records công khai ở mức cơ bản. - Các
trang/chính sách bảo mật được công bố. - Kiểm tra cấu hình robots.txt và
security.txt như thông tin tham khảo, không coi là bằng chứng lỗ hổng.

**Bắt buộc trước khi quét:** - Khách hàng xác nhận quyền sở hữu hoặc
quyền kiểm tra. - Xác minh domain bằng DNS TXT hoặc tệp xác minh. - Chỉ
quét hostname đã xác minh. - Giới hạn request, timeout, concurrency và
khung giờ. - Có nút dừng tác vụ và lịch sử kiểm tra.

**Không bao gồm trong MVP:** brute force, credential stuffing, khai thác
tự động, kiểm tra từ chối dịch vụ, quét diện rộng IP hoặc kiểm tra hệ
thống của bên thứ ba.

### 4.3 API Security Review

-   Nhập OpenAPI/Swagger specification do khách hàng cung cấp.
-   Kiểm tra cấu trúc endpoint, phương thức, schema và cơ chế xác thực
    được khai báo.
-   Phát hiện endpoint thiếu mô tả bảo mật hoặc schema đầu vào quá rộng.
-   Kiểm tra cấu hình CORS dựa trên cấu hình/response được cung cấp.
-   Rà soát mẫu phân quyền ở mức thiết kế.
-   Tạo checklist kiểm thử xác thực và phân quyền cho chuyên gia.
-   Kiểm tra động chỉ thực hiện trên môi trường staging/test được khách
    hàng cho phép.

Không tự suy diễn rằng API có lỗ hổng chỉ vì thiếu mô tả trong OpenAPI.
Mọi kết luận cần phân biệt rõ "phát hiện", "nghi vấn" và "cần xác minh
thủ công".

### 4.4 Source Code Security Review

-   Nhận repository archive hoặc kết nối Git có quyền tối thiểu.
-   Secret detection: token/key/password bị commit.
-   Dependency inventory và cảnh báo thư viện lỗi thời/lỗ hổng đã biết.
-   Static analysis theo ngôn ngữ hỗ trợ.
-   Kiểm tra cấu hình an toàn, quyền truy cập và xử lý lỗi.
-   Báo cáo file/dòng, mức độ tin cậy, hướng sửa.
-   Không tự động đẩy commit hoặc sửa code khi chưa được phê duyệt.

### 4.5 Security Configuration Checklist

-   Checklist máy chủ, cloud, database, tài khoản và sao lưu.
-   Khách hàng tự cung cấp cấu hình hoặc ảnh chụp đã loại bỏ bí mật.
-   Đối chiếu với baseline có phiên bản.
-   Ghi nhận ngoại lệ và lý do chấp nhận rủi ro.
-   Không yêu cầu khách hàng gửi mật khẩu, private key hoặc secret vào
    báo cáo.

### 4.6 Security Monitoring --- giai đoạn sau

-   Nhận log qua agent hoặc tích hợp có xác thực.
-   Chuẩn hóa sự kiện, phát hiện bất thường theo quy tắc.
-   Cảnh báo qua email/webhook.
-   Lưu dấu vết điều tra và trạng thái xử lý.
-   Có chính sách lưu trữ, phân quyền và kiểm soát truy cập chặt chẽ.

Không nên xây SOC/SIEM đầy đủ ngay từ đầu; chi phí vận hành và độ phức
tạp rất cao.

------------------------------------------------------------------------

## 5. Dịch vụ kiểm tra bảo mật

### 5.1 Gói dịch vụ đề xuất

  -----------------------------------------------------------------------
  Gói                     Phạm vi                 Đầu ra
  ----------------------- ----------------------- -----------------------
  Quick Security Check    Kiểm tra cấu hình công  Bản tóm tắt rủi ro
                          khai đã xác minh        

  Website Assessment      Website và cấu hình     Báo cáo phát hiện và
                          liên quan trong phạm vi khuyến nghị

  API Assessment          API/staging được cấp    Ma trận endpoint và
                          phép                    phát hiện

  Code Review             Repository được khách   Báo cáo theo file/dòng
                          hàng cấp quyền          

  Retest                  Xác minh các phát hiện  Báo cáo đóng/mở phát
                          sau khắc phục           hiện

  Continuous Check        Kiểm tra định kỳ theo   Dashboard và báo cáo
                          phạm vi cố định         theo kỳ
  -----------------------------------------------------------------------

### 5.2 Quy trình dịch vụ chuẩn

1.  **Tiếp nhận:** Ghi nhận mục tiêu, hệ thống, người liên hệ.
2.  **Xác minh quyền:** Chủ sở hữu hoặc giấy ủy quyền.
3.  **Chốt phạm vi:** Domain, IP, API, repository, môi trường, thời
    gian.
4.  **Rules of Engagement:** Kỹ thuật được phép, giới hạn tốc độ, điều
    cấm, đầu mối khẩn cấp.
5.  **Đánh giá rủi ro ban đầu:** Tác động vận hành và dữ liệu.
6.  **Thực hiện:** Chạy công cụ an toàn, ghi log và bằng chứng.
7.  **Xác minh:** Chuyên gia loại false positive, xác nhận mức độ.
8.  **Báo cáo:** Tóm tắt điều hành, chi tiết kỹ thuật, ưu tiên xử lý.
9.  **Bàn giao:** Họp giải thích, kế hoạch khắc phục.
10. **Retest:** Kiểm tra lại theo phạm vi đã thỏa thuận.
11. **Đóng dự án:** Xóa/hoàn trả dữ liệu theo chính sách và lưu biên
    bản.

### 5.3 Mẫu phạm vi kiểm tra

Mỗi dự án phải có: - Tên khách hàng và người phê duyệt. - Tài sản được
phép kiểm tra. - Tài sản loại trừ. - Môi trường:
production/staging/lab. - Ngày giờ bắt đầu/kết thúc. - Phương pháp được
phép. - Mức tải tối đa và giới hạn request. - Điều kiện dừng khẩn cấp. -
Cách liên hệ khi phát hiện sự cố. - Thời hạn lưu bằng chứng. - Chữ
ký/xác nhận điện tử của các bên.

------------------------------------------------------------------------

## 6. Phân loại rủi ro và chuẩn hóa phát hiện

Nên dùng CVSS khi phù hợp với lỗ hổng kỹ thuật, nhưng không dùng điểm
CVSS thay cho đánh giá tác động kinh doanh.

  -----------------------------------------------------------------------
  Mức                     Ý nghĩa                 SLA khuyến nghị để phản
                                                  hồi
  ----------------------- ----------------------- -----------------------
  Critical                Có thể gây chiếm quyền  Thông báo ngay theo hợp
                          hoặc lộ dữ liệu nghiêm  đồng
                          trọng                   

  High                    Tác động lớn, khả năng  1 ngày làm việc
                          khai thác đáng kể       

  Medium                  Rủi ro có điều kiện     3 ngày làm việc
                          hoặc phạm vi hạn chế    

  Low                     Tác động thấp hoặc cần  5 ngày làm việc
                          nhiều điều kiện         

  Informational           Cải thiện cấu hình/thực Theo kế hoạch
                          hành                    
  -----------------------------------------------------------------------

Mỗi finding nên có: - ID duy nhất. - Tiêu đề. - Tài sản và vị trí bị ảnh
hưởng. - Mức độ và độ tin cậy. - Mô tả tác động. - Bằng chứng tối thiểu
đã làm sạch. - Điều kiện tái hiện an toàn. - Khuyến nghị khắc phục. -
Tham chiếu chuẩn/CVE/CWE nếu thực sự phù hợp. - Trạng thái: New,
Confirmed, Accepted Risk, In Progress, Fixed, Retest Passed, Reopened. -
Người phụ trách và thời hạn.

------------------------------------------------------------------------

## 7. Bảo mật của chính nền tảng

Nền tảng bảo mật phải được thiết kế an toàn hơn một ứng dụng thông
thường.

### 7.1 Danh tính và phân quyền

-   MFA cho tài khoản quản trị và chuyên gia.
-   RBAC: Owner, Admin, Analyst, Client, Read-only.
-   Tenant isolation; khách hàng không thể xem dữ liệu tenant khác.
-   Quyền tối thiểu cho worker, token và connector.
-   Phiên đăng nhập có thời hạn, thu hồi được.

### 7.2 Bảo vệ dữ liệu

-   TLS khi truyền dữ liệu.
-   Mã hóa dữ liệu lưu trữ và backup.
-   Quản lý khóa riêng, không hardcode khóa trong mã nguồn.
-   Che secret trong log và báo cáo.
-   Chính sách retention theo loại dữ liệu.
-   Xóa dữ liệu có xác nhận và audit trail.
-   Không dùng file khách hàng để huấn luyện AI nếu chưa có đồng ý
    riêng.

### 7.3 Cô lập tác vụ

-   Mỗi job chạy trong worker/container riêng.
-   Không chạy file khách hàng trực tiếp trên máy chủ ứng dụng.
-   Chặn network egress mặc định đối với file analyzer.
-   Giới hạn CPU, RAM, thời gian, dung lượng và số tiến trình.
-   Chặn archive bomb, path traversal, symlink và file lồng quá sâu.
-   Worker không có quyền truy cập database trực tiếp ngoài API cần
    thiết.
-   Dọn môi trường sau mỗi job.

### 7.4 An toàn web và API

-   Kiểm tra input, output encoding và chống injection.
-   CSRF protection phù hợp với mô hình xác thực.
-   Rate limiting và abuse detection.
-   CORS allowlist.
-   Security headers.
-   Quản lý secret qua secret manager.
-   Dependency scanning và cập nhật bản vá.
-   Backup có kiểm tra khả năng khôi phục.

### 7.5 Quản trị và kiểm toán

-   Audit log cho đăng nhập, tải file, tạo job, xem báo cáo, xuất dữ
    liệu và thay đổi quyền.
-   Cảnh báo hành vi bất thường.
-   Quy trình ứng phó sự cố.
-   Kiểm thử bảo mật độc lập trước khi phát hành lớn.
-   Quản lý lỗ hổng của chính sản phẩm.

------------------------------------------------------------------------

## 8. Công nghệ đề xuất

Đây là cấu hình tham khảo, có thể thay đổi theo năng lực đội ngũ.

  ------------------------------------------------------------------------
  Lớp                     Công nghệ gợi ý          Vai trò
  ----------------------- ------------------------ -----------------------
  Frontend                React / Next.js          Portal và dashboard

  Backend API             Python FastAPI           API và nghiệp vụ

  Database                PostgreSQL               Người dùng, dự án,
                                                   findings

  Queue                   Redis + worker queue     Điều phối job

  File storage            S3-compatible object     Tệp và bằng chứng mã
                          storage                  hóa

  Workers                 Docker containers        Chạy công cụ cô lập

  Authentication          OIDC provider            Đăng nhập, MFA

  Observability           OpenTelemetry +          Theo dõi vận hành
                          metrics/logs             

  Reporting               HTML/PDF/JSON/Markdown   Báo cáo

  Deployment              Docker Compose trước,    Triển khai
                          orchestration sau        
  ------------------------------------------------------------------------

Không cần dùng toàn bộ công nghệ ngay trong bản đầu. Ưu tiên ít thành
phần, dễ vận hành và có thể kiểm soát.

------------------------------------------------------------------------

## 9. Thiết kế dữ liệu cấp cao

Các thực thể chính:

-   `users`: tài khoản.
-   `organizations`: tổ chức/tenant.
-   `memberships`: vai trò người dùng trong tổ chức.
-   `assets`: domain, API, repository, file workspace.
-   `authorizations`: bằng chứng quyền kiểm tra, phạm vi và thời hạn.
-   `projects`: dự án đánh giá.
-   `scan_jobs`: tác vụ và trạng thái.
-   `tool_runs`: phiên bản công cụ, cấu hình và kết quả.
-   `findings`: phát hiện chuẩn hóa.
-   `evidence`: bằng chứng đã làm sạch và mã hóa.
-   `reports`: báo cáo phát hành.
-   `retests`: kết quả kiểm tra lại.
-   `audit_events`: nhật ký kiểm toán.
-   `subscriptions`: gói dịch vụ và giới hạn sử dụng.

Mọi truy vấn dữ liệu phải gắn tenant ID và được kiểm tra quyền ở
backend, không chỉ ẩn giao diện ở frontend.

------------------------------------------------------------------------

## 10. Luồng sử dụng chính

### Luồng A --- Khách hàng tự kiểm tra file

1.  Đăng nhập.
2.  Chọn File Security Analyzer.
3.  Đọc và chấp nhận chính sách xử lý file.
4.  Tải tệp lên.
5.  Hệ thống kiểm tra dung lượng, loại file và hash.
6.  Tạo job trong queue.
7.  Worker cô lập phân tích file.
8.  Findings Engine chuẩn hóa kết quả.
9.  Khách hàng xem dashboard.
10. Tải báo cáo và xóa file khi cần.

### Luồng B --- Kiểm tra website đã xác minh

1.  Khách hàng thêm domain.
2.  Xác minh quyền qua DNS TXT hoặc phương thức tương đương.
3.  Khai báo hostname và phạm vi.
4.  Chọn kiểm tra thụ động.
5.  Hệ thống thực hiện kiểm tra giới hạn tốc độ.
6.  Hiển thị findings cùng bằng chứng.
7.  Khách hàng giao việc khắc phục.
8.  Chạy lại để so sánh kết quả.

### Luồng C --- Dịch vụ đánh giá chuyên gia

1.  Tạo proposal và phạm vi.
2.  Khách hàng xác nhận quyền và Rules of Engagement.
3.  Chuyên gia tạo project.
4.  Chạy công cụ hỗ trợ.
5.  Chuyên gia xác minh thủ công.
6.  Phát hành báo cáo.
7.  Khách hàng khắc phục.
8.  Thực hiện retest và đóng dự án.

------------------------------------------------------------------------

## 11. Giao diện sản phẩm

### Dashboard khách hàng

-   Tổng quan điểm tư thế bảo mật.
-   Số phát hiện theo mức độ.
-   Tài sản đang theo dõi.
-   Lịch sử kiểm tra.
-   Việc cần khắc phục.
-   Báo cáo mới nhất.

### Dashboard chuyên gia

-   Danh sách dự án.
-   Phạm vi và trạng thái ủy quyền.
-   Job đang chạy.
-   Findings chờ xác minh.
-   Bằng chứng và ghi chú.
-   Báo cáo chờ duyệt.
-   Lịch retest.

### Dashboard quản trị

-   Người dùng và tổ chức.
-   Hạn mức và thanh toán.
-   Tình trạng worker.
-   Lỗi tác vụ.
-   Audit log.
-   Cảnh báo bảo mật nền tảng.

Không hiển thị điểm "Security Score" như một chứng nhận an toàn. Điểm
chỉ là chỉ báo xu hướng, phải giải thích cách tính và giới hạn.

------------------------------------------------------------------------

## 12. Mô hình doanh thu

Có thể kết hợp nhiều dòng doanh thu:

  Dòng doanh thu     Cách tính
  ------------------ --------------------------------------------------
  Free               Giới hạn số lần quét và dung lượng
  Pro cá nhân        Thuê bao tháng/năm
  Team               Theo số thành viên và tài sản
  Business           Theo số tài sản, lịch quét và tính năng quản trị
  Assessment         Báo giá theo phạm vi và độ phức tạp
  Retest             Theo lần hoặc nằm trong gói
  Managed Security   Phí định kỳ cho giám sát và tư vấn

### Nguyên tắc định giá

Không định giá chỉ theo số nút bấm hay số lượng công cụ. Hãy định giá
theo: - Số tài sản và môi trường. - Độ sâu đánh giá. - Tần suất. - Thời
gian chuyên gia. - SLA và mức hỗ trợ. - Thời hạn lưu trữ và yêu cầu tuân
thủ.

Nên phỏng vấn 10--15 khách hàng tiềm năng trước khi chốt giá. Không giả
định rằng khách hàng sẽ trả tiền chỉ vì công cụ có nhiều tính năng.

------------------------------------------------------------------------

## 13. Lộ trình phát triển 90 ngày

### Giai đoạn 1 --- Ngày 1--15: Nền tảng tối thiểu

-   Chốt phân khúc khách hàng đầu tiên.
-   Thiết kế UI và luồng đăng nhập.
-   Tạo organization/tenant và RBAC.
-   Tạo project, asset, scan job.
-   Thiết kế audit log.
-   Viết chính sách xử lý dữ liệu và phạm vi ủy quyền.

**Đầu ra:** Portal cơ bản, quản lý người dùng và dự án.

### Giai đoạn 2 --- Ngày 16--35: File Security Analyzer

-   Upload an toàn.
-   Kiểm tra loại file, hash và metadata.
-   Phân tích PDF/Office ở chế độ không thực thi.
-   Phát hiện liên kết, macro và nội dung chủ động.
-   Quét dấu hiệu dữ liệu nhạy cảm theo mẫu.
-   Worker sandbox.
-   Findings và báo cáo.

**Đầu ra:** Sản phẩm đầu tiên có thể demo cho khách hàng.

### Giai đoạn 3 --- Ngày 36--55: Website Posture Checker

-   Xác minh domain.
-   Kiểm tra TLS và security headers.
-   Cookie flags và redirect.
-   Giới hạn tốc độ.
-   Lịch sử và so sánh lần quét.
-   Xuất báo cáo.

**Đầu ra:** Công cụ kiểm tra cấu hình website an toàn.

### Giai đoạn 4 --- Ngày 56--70: Quy trình dịch vụ

-   Form tiếp nhận khách hàng.
-   Authorization và Rules of Engagement.
-   Quản lý scope.
-   Findings review.
-   Báo cáo chuyên gia.
-   Retest workflow.

**Đầu ra:** Có thể cung cấp dịch vụ đánh giá quy mô nhỏ.

### Giai đoạn 5 --- Ngày 71--90: Thử nghiệm thương mại

-   Mời 3--5 khách hàng thử nghiệm có kiểm soát.
-   Thu phản hồi về báo cáo và quy trình.
-   Đo thời gian xử lý mỗi assessment.
-   Sửa false positive.
-   Hoàn thiện gói dịch vụ và giá thử nghiệm.
-   Kiểm thử bảo mật độc lập cho chính nền tảng.

**Đầu ra:** MVP có khách hàng thử nghiệm, quy trình vận hành và giả
thuyết doanh thu được kiểm chứng bước đầu.

------------------------------------------------------------------------

## 14. Chỉ số cần theo dõi

### Sản phẩm

-   Tỷ lệ job thành công.
-   Thời gian xử lý trung bình.
-   Tỷ lệ phát hiện sai.
-   Tỷ lệ findings được xác minh.
-   Tỷ lệ khách hàng quay lại.
-   Số tài sản hoạt động mỗi tenant.

### Dịch vụ

-   Thời gian từ tiếp nhận đến báo cáo.
-   Tỷ lệ dự án đúng tiến độ.
-   Tỷ lệ phát hiện được khắc phục.
-   Tỷ lệ retest thành công.
-   Mức hài lòng khách hàng.
-   Biên lợi nhuận theo dự án.

### An toàn nền tảng

-   Sự cố rò rỉ dữ liệu.
-   Tỷ lệ worker bị lỗi/cô lập bất thường.
-   Số lần truy cập trái quyền.
-   Thời gian xử lý lỗ hổng của chính nền tảng.
-   Tỷ lệ backup khôi phục thành công.

------------------------------------------------------------------------

## 15. Rủi ro kinh doanh và cách giảm thiểu

  -----------------------------------------------------------------------
  Rủi ro                              Cách giảm
  ----------------------------------- -----------------------------------
  Quét nhầm tài sản bên thứ ba        Xác minh quyền, allowlist, scope
                                      lock

  False positive                      Chuyên gia xác minh, confidence
                                      level

  File độc hại gây ảnh hưởng worker   Sandbox, giới hạn tài nguyên, không
                                      thực thi

  Rò rỉ dữ liệu khách hàng            Mã hóa, tenant isolation, retention

  Công cụ bị lạm dụng                 KYC phù hợp, rate limit, audit,
                                      khóa job

  Báo cáo gây hiểu lầm                Nêu rõ giới hạn, bằng chứng và mức
                                      tin cậy

  Chi phí vận hành tăng               Giới hạn gói, đo chi phí/job

  Khách hàng không trả phí            Bán thử dịch vụ trước khi mở rộng
                                      SaaS
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 16. Tuân thủ và đạo đức nghề nghiệp

Trước khi thương mại hóa tại Việt Nam, cần rà soát với chuyên gia pháp
lý về: - Quyền sở hữu và quyền được phép kiểm tra hệ thống. - Quy định
về an ninh mạng và dữ liệu cá nhân hiện hành. - Hợp đồng dịch vụ, phạm
vi ủy quyền và trách nhiệm các bên. - Lưu trữ, xử lý, chuyển dữ liệu và
thuê nhà cung cấp phụ. - Thông báo sự cố và nghĩa vụ bảo vệ dữ liệu. -
Điều kiện cung cấp dịch vụ cho khách hàng thuộc ngành nghề có yêu cầu
riêng.

Không quảng cáo dịch vụ như chứng nhận tuân thủ hoặc bảo đảm hệ thống
không thể bị tấn công nếu không có cơ sở và thẩm quyền phù hợp.

------------------------------------------------------------------------

## 17. Những gì KHÔNG nên làm ở phiên bản đầu

-   Không xây một nền tảng "quét mọi thứ".
-   Không chạy exploit tự động trên website production.
-   Không có brute-force/password spraying.
-   Không chạy stress test hoặc DoS.
-   Không quét IP range diện rộng.
-   Không thực thi macro, script hay file khách hàng.
-   Không gửi dữ liệu nhạy cảm đến AI bên ngoài theo mặc định.
-   Không tự động sửa hệ thống khách hàng.
-   Không đưa ra chứng nhận "100% an toàn".
-   Không xây SOC/SIEM lớn trước khi có khách hàng và năng lực vận hành.

------------------------------------------------------------------------

## 18. Đề xuất MVP nên bắt đầu

**Tên MVP:** Security Workbench 1.0

Ba module đầu tiên:

1.  **File Security Analyzer** --- phân tích PDF/Office và metadata an
    toàn.
2.  **Website Security Posture Checker** --- kiểm tra HTTPS, TLS,
    headers và cookie trên domain đã xác minh.
3.  **Security Assessment Workspace** --- quản lý phạm vi, bằng chứng,
    findings, báo cáo và retest.

Đây là sự cân bằng giữa: - Có sản phẩm để khách hàng tự dùng. - Có công
cụ để chuyên gia làm dịch vụ. - Có dữ liệu vận hành để cải tiến. - Có mô
hình thu phí định kỳ và dự án.

### Tiêu chí hoàn thành MVP

-   [ ] Đăng nhập và MFA cho vai trò nhạy cảm.
-   [ ] Tách dữ liệu theo tenant.
-   [ ] Có xác minh quyền trước khi kiểm tra website.
-   [ ] Có worker cô lập cho phân tích file.
-   [ ] Có giới hạn tài nguyên và cơ chế dừng job.
-   [ ] Có findings với bằng chứng và confidence.
-   [ ] Có báo cáo tải xuống.
-   [ ] Có audit log.
-   [ ] Có chính sách retention và xóa dữ liệu.
-   [ ] Có quy trình xác minh thủ công và retest.
-   [ ] Đã kiểm thử bảo mật chính nền tảng.

------------------------------------------------------------------------

## 19. Quyết định cần chốt trước khi viết code

Để tránh xây quá rộng, cần chốt 5 quyết định:

1.  **Khách hàng đầu tiên:** công ty phần mềm nhỏ, doanh nghiệp có
    website, hay đội IT nội bộ?
2.  **Sản phẩm đầu tiên:** File Security Analyzer hay Website Security
    Posture Checker?
3.  **Hình thức triển khai:** SaaS cloud, cài riêng cho khách hàng, hay
    cả hai?
4.  **Đội ngũ:** một người phát triển trước hay có chuyên gia kiểm thử
    cùng tham gia?
5.  **Mức tự động hóa:** công cụ chỉ đưa cảnh báo hay có chuyên gia xác
    minh và phát hành báo cáo?

### Khuyến nghị mặc định

Bắt đầu với **File Security Analyzer + Assessment Workspace**, sau đó
thêm Website Security Posture Checker. Hai module đầu tạo nền móng tốt
cho xử lý file an toàn, quản lý bằng chứng và báo cáo dịch vụ; module
website bổ sung nhu cầu kiểm tra định kỳ.

**Định vị thương hiệu gợi ý:**

> Security Workbench --- Công cụ bảo mật dễ dùng, đánh giá có bằng
> chứng, khắc phục có lộ trình.

**Thông điệp bán hàng:**

> Không chỉ tìm ra rủi ro. Chúng tôi giúp bạn hiểu rủi ro, ưu tiên xử lý
> và xác minh rằng vấn đề đã được khắc phục.
