/**
 * Download Figma MCP assets to public/assets/figma/
 * Run: npm run assets:download
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(__dirname, '..', 'public', 'assets', 'figma')

const ASSETS = [
  // TabBar icons (Dashboard frame 48:358 — canonical)
  ['icons/tab-home-active.svg', '5d6ef727-a167-4585-892e-28fe481df20d'],
  ['icons/tab-home.svg', 'a1192faf-82bb-44a2-97ae-51b3edd028a1'],
  ['icons/tab-match.svg', '3935bd92-bd25-471f-beee-41e488be3fc0'],
  ['icons/tab-match-active.svg', '05bbe772-2cbe-4fe1-aa81-807f9abe1897'],
  ['icons/tab-meetup.svg', '5a8bdec7-2a39-498b-9ed3-010d12914236'],
  ['icons/tab-meetup-active.svg', '9cd3a37c-e5bd-41a3-835c-e9119e4ecc43'],
  ['icons/tab-crm.svg', '989f637d-f143-45af-ae27-5905dddbdeb7'],
  ['icons/tab-crm-active.svg', 'b86724df-901c-4260-bc3b-1dde48cfd886'],
  ['icons/tab-profile.svg', '5fe93328-8361-471f-9f2f-36c855582b9e'],
  ['icons/tab-profile-active.svg', '249f36a8-2c82-4f06-aaa4-7dbd718ef8d8'],
  // Header icons
  ['icons/icon-scan.svg', '5bdcaa0a-2e16-4dec-b874-ee8515b3e4f3'],
  ['icons/icon-bell.svg', '699d39c1-9eaf-4594-ba60-af61865f8279'],
  ['icons/icon-back.svg', '1a935c73-76cc-4288-a75f-b06fb27a9592'],
  ['icons/icon-filter.svg', 'a87ae252-1280-4444-8633-e63ea827148e'],
  ['icons/icon-arrow-right.svg', '1f41c825-5738-4349-814e-3b9735f12a85'],
  ['icons/icon-chevron-right.svg', '1f41c825-5738-4349-814e-3b9735f12a85'],
  ['icons/icon-more.svg', '71697836-d58b-46ba-883a-ac590b283e19'],
  ['icons/icon-close.svg', '7674c6cf-0248-400e-b634-2ffc9a042c06'],
  ['icons/icon-calendar-check.svg', '8672f897-0bf2-493f-8b68-464deb945126'],
  ['icons/icon-clock.svg', '61f45390-7fd8-43db-bea9-aaf378668554'],
  ['icons/icon-target.svg', '1cc1197b-16f2-4835-ae36-484dde74ee37'],
  ['icons/icon-star-match.svg', 'caf44b11-663a-4071-ad3a-826a0c830ebf'],
  ['icons/icon-calendar-event.svg', 'fadac801-92c5-4b7b-80ca-3377988232bc'],
  // Login
  ['login/ai-motif-vector-1.svg', '5c4cbd9d-fc1c-4c77-ab8b-6380c3a7d7a5'],
  ['login/ai-motif-vector-2.svg', 'e6d641ba-1598-4dbd-9c8a-ef4e0d9ec510'],
  ['login/ai-motif-vector-3.svg', 'ef321144-7922-4fbd-a219-08765a12d082'],
  ['login/wechat-icon.svg', '3a538144-b6cc-4382-a776-025ead98e79e'],
  ['login/invite-code-icon.svg', '5fcfb1a3-cf99-4303-8682-78806f59dfaf'],
  ['login/support-icon.svg', '83352499-d074-4291-9292-384c56775150'],
  // Avatars
  ['avatars/alice-chen.jpg', '4e24b2b9-2800-4431-94ff-5dba42fcbaad'],
  ['avatars/lin-weiyu.jpg', '8e953776-f118-4343-b2ec-5d497ab9ef0a'],
  ['avatars/li-mingxuan.jpg', '027b019b-ead3-40bc-90e3-ca5933c53c4a'],
  ['avatars/wang-rui.svg', '17f978ca-8aa3-469c-b9a1-a86765dc307d'],
  ['avatars/chen-jingjing.jpg', 'fa6347b0-c156-495e-93f3-1e3847382db8'],
  ['avatars/li-siting.jpg', '9ac44c8f-863b-4a87-824d-be1f506b1d1e'],
  ['avatars/profile-li-ming.jpg', '24cd0703-82c3-4f20-a13f-4790235651fd'],
  ['avatars/sarah-chen.jpg', 'c333bde5-8276-4725-b9fc-9db390d1c052'],
  ['avatars/organizer-admin.jpg', '276e682c-5415-4530-a962-bbe7d358318c'],
  // Empty states
  ['empty-states/no-recommendations.svg', '43f1582f-cb72-4ae8-80c7-f1a4982d8200'],
  ['empty-states/no-meetups.svg', '2f9b8a95-2cf1-45f8-a881-77553e2e87f4'],
  ['empty-states/network-error.svg', '8ce26304-089e-4aa5-be67-b5829dbbfde9'],
  ['empty-states/user-left.svg', '61d2e31f-e4c7-4c77-ab08-39e8a796a64a'],
  ['empty-states/no-search.svg', '72657f05-36fe-4832-b63a-a61306e73242'],
  ['empty-states/no-followups.svg', '91c01e91-c85c-44d4-9a8a-88a412314987'],
  ['empty-states/ai-parse-fail.svg', 'cf203a34-9ef8-49c0-9a25-4329442cdf47'],
  ['empty-states/event-ended.svg', '05bf5e0e-8404-451d-b142-28c3d19d44c5'],
  ['empty-states/meeting-point-closed.svg', 'b1341c8f-8c94-4ff8-82c7-7f62e3fd8ea8'],
  // Scan states
  ['scan/state-a-avatar.jpg', '33c51fe2-0aef-48ca-932f-687d8547df0e'],
  ['scan/state-a-match-ring.svg', '5c6766b7-d577-46b6-9659-db80affb7477'],
  ['scan/state-a-radar-icon.svg', '6c0a193f-48b5-462b-8fe7-cfbc7339fab3'],
  ['scan/state-b-icon.svg', 'aa93a0b6-7bde-4ea1-b9ec-d3d8b46f1320'],
  ['scan/state-c-icon.svg', '44162fbe-2ed9-474b-8458-d5f31579092c'],
  ['scan/state-c-avatar.jpg', '9ac44c8f-863b-4a87-824d-be1f506b1d1e'],
  ['scan/state-d-invalid.svg', 'd70020c6-a98f-46ae-b3c0-e39c5e722b02'],
  ['scan/state-d-back.svg', 'a7fea1d9-91a3-4878-aff1-8926dec04892'],
  ['scan/state-d-bell.svg', 'f22bf221-6571-4758-8b0e-4f4aa79fe6d0'],
  ['scan/state-d-rescan.svg', '29529ef2-bb99-4c36-9544-30b09dd0e3c7'],
  ['scan/state-e-icon.svg', '0c12456e-d1fd-4717-ae41-bd45dbe28a57'],
  ['scan/state-e-badge.svg', '5b39eaa0-33eb-4c46-87a8-8a8769c92efa'],
  ['scan/header-back.svg', '037748dc-739d-4fc3-9db3-e4a24c21b763'],
  ['scan/header-bell.svg', 'a8500764-59e0-45ac-8bb7-85f0cd9083c2'],
  // Profile 51:1102
  ['profile/icon-settings.svg', '105450f9-1635-4f9e-879d-385640f67d8e'],
  ['profile/icon-bell-header.svg', 'e6d77c93-2b01-480b-928b-b33f315f3954'],
  ['profile/stat-clock.svg', 'cc5d7ef1-58e4-458f-a2d9-5c7643eede73'],
  ['profile/stat-trend.svg', 'dbc33272-f81b-4497-8aa3-588997950846'],
  ['profile/stat-handshake.svg', '8ecbaf46-8e90-4e2d-9a2e-c520592af3d1'],
  ['profile/stat-message.svg', 'db32796a-91f7-4ac2-850a-60e872b47c83'],
  ['profile/section-profile.svg', '96e8afcf-5007-422b-af4f-89f855e9d67c'],
  ['profile/section-activity.svg', 'a9fcef14-6658-4254-aca9-72cbb4532a85'],
  ['profile/enterprise-building.svg', '31650c5b-7765-4dfa-9219-b2a63a55168a'],
  // ProfileEdit 51:588
  ['profile-edit/back.svg', '67847726-3825-47b5-bed5-6904a248af1b'],
  ['profile-edit/avatar-placeholder.svg', '39076809-78ed-4d5e-af9b-3d4caf0c8fce'],
  ['profile-edit/camera.svg', '321fec1b-390a-400c-8085-5e5ac8d69302'],
  ['profile-edit/wechat.svg', '181f1524-18f0-4038-97eb-badd9b000752'],
  ['profile-edit/phone.svg', '22701a79-85b9-4c02-9dc2-3e8947efbeb2'],
  ['profile-edit/toggle-knob.svg', '0acabe1f-1572-49fd-8cc1-f77abdfb96bb'],
  ['profile-edit/add-supply.svg', '7043350e-48c9-4c0d-bdf2-4eb35cb589fc'],
  ['profile-edit/tag-close.svg', '761c7e93-7fb3-4409-bb8a-bf43e5a45a8b'],
  ['profile-edit/custom-plus.svg', 'e37ae86a-a0db-459e-8407-5ffbad5a54b4'],
  ['profile-edit/add-demand.svg', 'b6ed038a-0240-4c71-ae9f-df777e1177af'],
  ['profile-edit/demand-close.svg', '5d0e1acd-f254-4b4a-80df-dd91651d04c9'],
  ['profile-edit/outfit.svg', '6962c67f-4845-4b95-837f-3f043196e805'],
  // Icebreaker 48:690
  ['icebreaker/robot.svg', 'bc7a995d-4779-4694-9185-fbc1e0b0a9d2'],
  ['icebreaker/sparkle.svg', 'a5a11d63-ff65-431a-94f4-543efcd3850e'],
  ['icebreaker/send.svg', 'cadae1c5-1cd6-42cd-b574-ad9a5f0ddfd9'],
  ['icebreaker/briefcase.svg', 'b566806c-032b-4d3e-a96c-75fcad689c0a'],
  ['icebreaker/copy.svg', '9ccb6f61-b12c-46df-b085-8148073bd112'],
  ['icebreaker/calendar.svg', '2bb2de33-950e-4250-af58-59290d07d92c'],
  ['icebreaker/refresh.svg', 'cecd8a01-1fd4-4c69-ade0-454648103b60'],
  ['icebreaker/back.svg', 'd931a287-14bc-4855-bc8d-74771c5b9bff'],
  // QuotaLimit 51:913
  ['quota/hourglass.svg', '1bbe006c-4c2b-49b5-ad22-d01834e32ec9'],
  ['quota/bookmark.svg', '807720bc-8ebe-4c27-b5e4-dd2622f66c55'],
  ['quota/send-card.svg', 'e0a74e20-2646-4537-914d-60445772da91'],
  ['quota/add-later.svg', '83a2249b-0345-45bf-8327-81074530623a'],
  ['quota/reset-clock.svg', '787f6abf-925b-4893-826c-3582c170537b'],
  // Followups 49:1925
  ['followups/ai-badge.svg', '4f3ada7c-2b07-4e45-8557-2936813d8d44'],
  ['followups/copy-script.svg', '5c951fec-de30-4d7c-b103-3e3df7197f6e'],
  ['followups/check.svg', 'ef54f93f-274b-4699-8b22-addd94e82e8b'],
  ['followups/message.svg', '9eb18fdb-6776-44c1-ba5f-52834e3bfa56'],
  ['followups/chevron-down.svg', 'd3c31433-40b2-473a-a0a8-dc008c2badf8'],
  ['followups/back.svg', '6299889d-992e-4fac-bc5d-5360ef85d8e6'],
  // ActivitySwitch 51:1286
  ['activity/calendar.svg', 'c2b0ab3b-c9a1-4a9a-a8b9-1b0335b5467f'],
  ['activity/location.svg', '43d49b75-60c3-4675-a34b-ae3d5a87d27e'],
  ['activity/history.svg', '0a5121d7-aa35-471e-a35e-481110a9a542'],
  ['activity/event-rocket.svg', 'ef20e872-f2cf-4967-b8a7-cdcc30c9cb2b'],
  ['activity/event-alumni.svg', 'f0ea2839-2cf7-40cf-838c-cf4a97175bd6'],
  ['activity/event-design.svg', '1ad0acac-4fd4-4139-9f51-9fc20ff77478'],
  ['activity/scan-code.svg', '037dd73f-29d8-4c4c-9627-381a56aa12ff'],
  ['activity/header-scan.svg', '7e9179f4-5d8b-421b-b15d-15a56ac0ca03'],
  ['activity/header-bell.svg', 'e9fb70e6-d41a-4b0b-b9c5-0aca4cd9b0b1'],
  // Enterprise 49:1714
  ['enterprise/sync.svg', 'dafdce0f-d505-48dc-81db-ab791bc88365'],
  ['enterprise/leads.svg', 'a6913f25-a8c8-4203-b4c7-1ff329241427'],
  ['enterprise/trend-up.svg', 'b46fb81f-5936-40aa-a571-d9d079e33146'],
  ['enterprise/star.svg', '17dcb140-2703-431f-8be7-3709379dc7fe'],
  ['enterprise/tasks.svg', '63d0abe8-4486-42f6-820c-a098ca66b10f'],
  ['enterprise/conversion.svg', '707d6d6d-2ac0-4449-b539-d49f40c4b5cc'],
  ['enterprise/chart.svg', '0205f7a6-c8ae-451f-a5fe-a869df764299'],
  ['enterprise/avatar-zhang.jpg', '7f78adc0-0adf-455a-8f82-5dde6c0a1cef'],
  ['enterprise/avatar-li.jpg', 'd581e15e-ba05-4300-9970-278eb2ad0fd5'],
  ['enterprise/avatar-wang.jpg', '518a4108-bfc2-4c67-aede-1e2ca237f90b'],
  // Organizer 51:1751
  ['organizer/coffee.svg', '3c503929-0927-435c-af4f-91c4adfc83f2'],
  ['organizer/meeting-room.svg', 'd768ad59-7353-4d76-82d7-2d07877dce39'],
  ['organizer/tag-add.svg', 'ae5bbc11-c892-41a0-8611-5a7953b0dcdb'],
  ['organizer/vip-star.svg', '422bd3e7-bd79-4fb6-b8c6-e57b59b32937'],
  ['organizer/toggle.svg', '3f14b7c7-a7ac-4202-b0bd-4fd13f17ba6a'],
  ['organizer/rule-info.svg', 'ebee5d35-f861-4809-b7c8-93c6ea29e0e5'],
  ['organizer/team-group.svg', '662ec52e-4f0a-46c3-a321-e95564ce38cc'],
  ['organizer/header-scan.svg', '0a7c9cf7-157e-432a-805b-e6aae86837e9'],
  ['organizer/header-shield.svg', '1bae2fb6-c037-4990-9acd-e144fab5233e'],
  ['organizer/header-more.svg', '0d1c85d4-3290-4e5f-b607-0f3cbdad3008'],
  // Onboarding 48:2 / ProfileConfirm 51:2
  ['onboarding/icon-user.svg', '02e78387-893a-4612-bde3-f56db4fb79fd'],
  ['onboarding/icon-radar.svg', 'c76726c7-ff2c-4568-b581-fbf1d4569230'],
  ['onboarding/tag-close-supply.svg', 'e7544515-cb36-42a8-939a-f4146370a0f3'],
  ['onboarding/tag-close-demand.svg', 'b44802ec-718a-46b8-92f5-f62aed1a9bcc'],
  ['onboarding/icon-plus.svg', 'd4159174-033e-43cf-97cc-ed9688b1de00'],
  ['onboarding/icon-upload.svg', '5c7ecef9-0147-4936-bd34-a773b5b900a3'],
  ['onboarding/icon-ai-sparkle.svg', '819aa8b0-a4d7-490e-a8e8-90dc1dc2581c'],
  ['onboarding/icon-edit.svg', 'fbe8fad3-2e7d-4ff9-a744-ae7b38628af0'],
  ['onboarding/icon-supply-arrow.svg', '8f3131fa-6a29-458b-b155-df11bec7bb38'],
  ['onboarding/chip-close-supply.svg', '627f402c-8b3a-45af-b590-c5ab0b63cae9'],
  ['onboarding/chip-close-demand.svg', '1b684e11-9bd0-42a4-9808-285338c14a49'],
  ['onboarding/chip-add.svg', 'dce6ae7e-430d-459a-8870-c658e42dc27a'],
  ['onboarding/chevron-down.svg', '8ab92ba0-1733-4ee9-b9dc-6578ebf400e7'],
  // CardDetail 48:386
  ['avatars/zhang-wei-hero.png', 'd47e3070-67dd-4b25-b921-491e8d170e77'],
  ['card-detail/icon-shield.svg', '3075e74d-65b2-4044-bd6b-5aa67c0d92e6'],
  ['card-detail/icon-thumb.svg', '7fa0f763-95e0-4796-b630-0b4812af7b1f'],
  ['card-detail/icon-demand.svg', '32aa0640-e85a-4a61-a936-a1d999e7eb84'],
  ['card-detail/icon-supply.svg', 'ba965fc3-84bf-4619-8684-b25f5388121d'],
  ['card-detail/icon-more.svg', '40cb2d5c-42d7-4806-a008-4f059ab3fa27'],
  ['card-detail/icon-exchange.svg', '7bff0191-a193-456c-ad16-c32cd91462b3'],
  ['card-detail/icon-send.svg', '0cc6c87c-c8d0-40d1-9e9d-4455fadaa40a'],
  // MeetupSend 48:501
  ['meetup-send/verified-badge.svg', '78bca91b-df13-4140-b1de-e7f55d256aa4'],
  ['meetup-send/icon-location.svg', 'd0e5b317-dfef-4851-88f2-ca5c06783a76'],
  ['meetup-send/point-coffee.svg', '09899ba4-6813-4eb7-b8f6-812d6a3f605a'],
  ['meetup-send/point-salon.svg', '83e3d048-fd2d-4d9f-a6cd-8fe2953aa020'],
  ['meetup-send/point-desk.svg', '8e0fcaea-077e-4574-b0ff-231feafcb182'],
  ['meetup-send/icon-walk.svg', '86d3c32f-c03b-4a62-b417-ad039e0b4013'],
  ['meetup-send/icon-check.svg', '9553552a-96c2-43b4-a0cf-6afb89af29dc'],
  ['meetup-send/icon-compass.svg', '6ad61001-5b20-433b-896b-54bfc603facf'],
  ['meetup-send/icon-clock-section.svg', '528097e9-ab81-43dd-9d5a-50fe5964b76c'],
  ['meetup-send/icon-more-dots.svg', 'a2904592-6ef6-435d-8932-5ad2970f6326'],
  ['meetup-send/icon-info.svg', '326d63b3-b21f-406a-9c7b-396411bc341a'],
  ['meetup-send/icon-send.svg', '3556fd04-53a1-4a33-9ce5-40e5a6eac7ef'],
  ['meetup-send/profile-photo.jpg', '1b8c1cbf-967a-48de-8af0-3f9089f04a58'],
  // Inbox (51:123)
  ['inbox/icon-star-match.svg', '771ca946-c797-481a-bf0b-7b7ae03e05b5'],
  ['inbox/icon-quote.svg', '4803e22b-ee0b-439f-99e7-967e95503c40'],
  ['inbox/icon-clock.svg', 'a2c1e581-4b26-431a-a4e9-cd2607843da6'],
  ['inbox/icon-location.svg', '6ccf7631-e013-4724-bfdf-e98c7168255c'],
  // MeetupDetail (51:467)
  ['meetup-detail/icon-check.svg', 'd5328194-2a31-44b2-898e-2d082a93317f'],
  ['meetup-detail/icon-hanger.svg', 'e56272c7-8cb4-468a-afa0-f93167d0dd52'],
  ['meetup-detail/icon-clock.svg', '62ee8851-39b3-4c3e-9763-837e890fe909'],
  ['meetup-detail/icon-pin.svg', '678ea302-89d1-412b-a981-00ccb2ce772e'],
  ['meetup-detail/icon-walk.svg', '5274ba2b-d953-472c-add1-f69d1644d5e7'],
  ['meetup-detail/icon-person.svg', '51252011-5399-4a6e-855a-ab06cd58c348'],
  ['meetup-detail/icon-walk-gray.svg', '2b963952-02cb-467f-a8f9-663ac8d4619c'],
  ['meetup-detail/icon-ai.svg', '7ed0b351-46c1-40cf-b10a-d59aba1f75bf'],
  ['meetup-detail/icon-bubble.svg', '122dd468-123c-4054-86c0-2035e24fd331'],
  ['meetup-detail/icon-message.svg', 'd2339062-3713-450a-8d7b-54c9cb4738ff'],
  ['meetup-detail/icon-radar.svg', '32ea11ab-fbb3-4537-a00b-29dfb4a5187f'],
  // FindMode (48:622)
  ['find-mode/icon-shirt.svg', 'e64603ff-a95d-4ff8-a787-296b7754bfa4'],
  ['find-mode/icon-pin.svg', '8a3b03c7-dd13-483e-af17-6b967fb1bfac'],
  ['find-mode/icon-confirm.svg', 'c0bb429c-1036-4bd3-85aa-f1089866878a'],
  ['find-mode/icon-back.svg', '60044789-0d26-4fdb-b856-194d6739b3d9'],
  ['find-mode/icon-target.svg', 'e4d5a9df-8dc9-4a41-be13-a72c8faa19a7'],
  // Memo (49:1641)
  ['memo/icon-handshake.svg', '107d2362-63da-4b8b-b3c3-948088c872ed'],
  ['memo/icon-calendar.svg', '9ac74d3f-ee7c-4684-bd82-491e2e917d14'],
  ['memo/icon-save.svg', '801e06cf-3c3a-4667-8625-3418c5631983'],
  ['memo/icon-close.svg', 'df0b6e28-fe84-4fc0-b9bd-9b8af026dda3'],
  // MeetupFail (48:767)
  ['meetup-fail/icon-calendar-cancel.svg', '351902fa-f15c-45ac-a8aa-f56f9b0d1a5c'],
  ['meetup-fail/icon-message.svg', '898125bc-a354-415c-a71a-1b4f417f594a'],
  ['meetup-fail/icon-folder.svg', '9d088d39-a687-41dc-a182-dcc707a64433'],
  ['meetup-fail/icon-reschedule.svg', '5b0ac516-e6fa-4dc0-a12d-baca6b5d1d24'],
  ['meetup-fail/icon-chevron.svg', '966662d9-d5a8-4859-9885-a933ee6c8145'],
  ['meetup-fail/icon-close.svg', '1a7b615b-d180-4ec6-8654-af78872b0a6a'],
  // CRM / ContactDetail (49:1004, 49:850, 60:2, 51:309)
  ['icons/icon-search.svg', '336d7b35-70b3-4750-a5c4-a855c0d662a5'],
  ['icons/icon-calendar-small.svg', 'a8248a02-ad4d-475e-a30d-cdae25272056'],
  ['icons/icon-tag-small.svg', '442f395f-3406-4cbc-b453-470987b8d95b'],
  ['icons/icon-filter-sliders.svg', '1c4b4353-5509-4271-98df-3a8e35d19dee'],
  ['icons/icon-copy.svg', '15cbf427-07f5-4e5e-ba21-17babd1cb670'],
  ['icons/icon-spark.svg', '1a6bafb4-7bc9-4b04-a0ee-c176e84a3deb'],
  ['icons/icon-contact-archive.svg', '2770ae21-ad55-410a-b859-867b2a9009c8'],
  ['icons/icon-value-matrix.svg', 'a5fc6503-4de5-46aa-aab5-9ca400738d5c'],
  ['icons/icon-memo.svg', '938b2351-283f-4ae2-9803-adb517aa5295'],
  ['icons/icon-more-dots.svg', '78ef997e-81a9-441e-9ff6-f84c62e7ce8b'],
  ['icons/icon-follow-alarm.svg', '15ac2a99-175b-4340-a5c2-b196fb50ec3f'],
  ['icons/icon-match-bolt.svg', '42ce9359-1485-4f84-bc3b-09c7a4ab42ba'],
  ['icons/icon-meetup-enter.svg', '37ba3a9c-38fc-493d-bb1a-805d19bbf7a2'],
  ['icons/icon-meetup-prepare.svg', '02a0914e-cb0d-41a8-910a-8f7e08a0e527'],
  ['icons/icon-task-next.svg', '36378b24-3fd1-4dff-93d9-bc190604076a'],
  ['icons/icon-task-follow.svg', '7f50fe8c-b3a4-405a-a47b-d9f1f48c58a2'],
  ['crm/sarah-chen.jpg', '85bcec3a-2f08-4950-994b-2bfbdd61ee88'],
  ['crm/david-kim.jpg', '1f75252d-42b8-4af1-90e4-2cea5c8b5ce5'],
  ['crm/zhang-zhiyu.jpg', 'c93aea52-2f8f-46d6-9a6c-135b695db1a3'],
  ['crm/li-xue.jpg', '3df009da-67c9-49be-8122-29aa56057ff9'],
  ['crm/lin-xiaoyue.jpg', '1848479f-6f7b-479b-b8c8-f8ae02093a0f'],
  ['crm/benjamin-moore.jpg', '52d7afe8-debc-4ebf-8092-577339f890fd'],
  ['crm/catherine-liu.jpg', '461dafa8-bdc2-4ec6-9158-22f6b0fbf479'],
  // Dashboard hero — Figma 48:229
  ['icons/icon-hero-calendar.svg', '1fd271c5-041f-4fd2-9876-b592da41935d'],
  ['icons/icon-cta-arrow-small.svg', 'c916a472-fed0-454c-8eec-94d66ad9f6a1'],
  ['icons/icon-bento-clock.svg', '4a0f5877-ad9b-4933-87b1-863f89e39a71'],
  ['icons/icon-bento-target.svg', '7d11ed7c-491b-40a6-ae43-a5f1263db634'],
  // Home tasks — Figma 48:328 / 48:339
  ['icons/icon-task-handshake.svg', 'fc54a1f9-c20c-47dd-a59b-75f9efc1e1ce'],
  ['icons/icon-task-document.svg', '3da4959f-3d1f-4c56-8b3b-fc11e336c422'],
  // Match ignore — Figma 75:26
  ['icons/icon-match-ignore-close.svg', '86390038-aa7f-4f4f-b420-120e0621c7c2'],
  // Meetup manage sheet — Figma 51:1420
  ['meetup-manage/icon-reschedule.svg', '33fc3979-db9e-4612-8061-53a6ff56f61e'],
  ['meetup-manage/icon-cancel.svg', '2b82211e-8ac9-4438-abac-107529378c3b'],
  ['meetup-manage/icon-message.svg', '547bb577-24b7-4fab-938f-4d27b3113ed4'],
  ['meetup-manage/preview-avatar.jpg', '067de41e-34d5-412c-b8e1-cccb78ae3442'],
]

const BASE = 'https://www.figma.com/api/mcp/asset/'

async function downloadOne(relPath, assetId) {
  const dest = path.join(ROOT, relPath)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const url = BASE + assetId
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    const ext = detectExt(buf)
    let finalPath = dest
    if (ext) {
      const base = dest.slice(0, -path.extname(dest).length)
      finalPath = base + ext
    }
    fs.writeFileSync(finalPath, buf)
    if (finalPath !== dest && fs.existsSync(dest)) fs.unlinkSync(dest)
    return { relPath: path.relative(ROOT, finalPath).replace(/\\/g, '/'), ok: true, size: buf.length }
  } catch (e) {
    return { relPath, ok: false, error: String(e.message || e) }
  }
}

function detectExt(buf) {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png'
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) return '.jpg'
  const head = buf.slice(0, 200).toString('utf8')
  if (head.includes('<svg') || head.includes('<?xml')) return '.svg'
  return null
}

const results = []
for (const [rel, id] of ASSETS) {
  results.push(await downloadOne(rel, id))
}

const ok = results.filter((r) => r.ok)
const fail = results.filter((r) => !r.ok)
console.log(JSON.stringify({ downloaded: ok.length, failed: fail.length, fail, ok: ok.map((r) => r.relPath) }, null, 2))
