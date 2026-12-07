// Idiomas del overlay. El código es el de Data Dragon (de ahí salen también los
// nombres de los campeones en ese idioma). Lo usan la página (window.DraftI18n)
// y la app de Windows (require) para el menú de la bandeja.
//
// Para añadir un idioma: copia un bloque, cambia code/name y traduce los textos.
// roles: top, jungla, mid, bot, support (solo se usan si el nombre del jugador va oculto).
(() => {
  const LANGS = [
    { code: 'es_ES', name: 'Español (España)', planning: 'Declarando', finalization: 'Últimos ajustes', starting: 'Empezando',
      bans: 'Fase de baneos', picks: 'Fase de selección', coach: 'Coach', patch: 'Parche', player: 'Jugador', blue: 'AZUL', red: 'ROJO',
      roles: ['Top', 'Jungla', 'Mid', 'ADC', 'Support'] },
    { code: 'es_MX', name: 'Español (Latinoamérica)', planning: 'Declarando', finalization: 'Últimos ajustes', starting: 'Iniciando',
      bans: 'Fase de baneos', picks: 'Fase de selección', coach: 'Coach', patch: 'Parche', player: 'Jugador', blue: 'AZUL', red: 'ROJO',
      roles: ['Top', 'Jungla', 'Mid', 'ADC', 'Soporte'] },
    { code: 'en_US', name: 'English', planning: 'Planning', finalization: 'Finalization', starting: 'Game starting',
      bans: 'Ban phase', picks: 'Pick phase', coach: 'Coach', patch: 'Patch', player: 'Player', blue: 'BLUE', red: 'RED',
      roles: ['Top', 'Jungle', 'Mid', 'Bot', 'Support'] },
    { code: 'ko_KR', name: '한국어', planning: '전략 수립', finalization: '최종 준비', starting: '게임 시작',
      bans: '밴 단계', picks: '픽 단계', coach: '코치', patch: '패치', player: '선수', blue: '블루', red: '레드',
      roles: ['탑', '정글', '미드', '원딜', '서포터'] },
    { code: 'zh_CN', name: '简体中文', planning: '策略规划', finalization: '最终准备', starting: '游戏即将开始',
      bans: '禁用阶段', picks: '选择阶段', coach: '教练', patch: '版本', player: '选手', blue: '蓝方', red: '红方',
      roles: ['上单', '打野', '中单', '下路', '辅助'] },
    { code: 'zh_TW', name: '繁體中文', planning: '策略規劃', finalization: '最終準備', starting: '遊戲即將開始',
      bans: '禁用階段', picks: '選角階段', coach: '教練', patch: '版本', player: '選手', blue: '藍方', red: '紅方',
      roles: ['上路', '打野', '中路', '下路', '輔助'] },
    { code: 'ja_JP', name: '日本語', planning: 'プランニング', finalization: '最終準備', starting: 'ゲーム開始',
      bans: 'BANフェーズ', picks: 'ピックフェーズ', coach: 'コーチ', patch: 'パッチ', player: 'プレイヤー', blue: 'ブルー', red: 'レッド',
      roles: ['トップ', 'ジャングル', 'ミッド', 'ボット', 'サポート'] },
    { code: 'fr_FR', name: 'Français', planning: 'Planification', finalization: 'Derniers ajustements', starting: 'Lancement',
      bans: 'Phase de bans', picks: 'Phase de sélection', coach: 'Coach', patch: 'Patch', player: 'Joueur', blue: 'BLEU', red: 'ROUGE',
      roles: ['Top', 'Jungle', 'Mid', 'ADC', 'Support'] },
    { code: 'de_DE', name: 'Deutsch', planning: 'Planung', finalization: 'Letzte Anpassungen', starting: 'Spielstart',
      bans: 'Bannphase', picks: 'Auswahlphase', coach: 'Coach', patch: 'Patch', player: 'Spieler', blue: 'BLAU', red: 'ROT',
      roles: ['Top', 'Jungle', 'Mid', 'ADC', 'Support'] },
    { code: 'it_IT', name: 'Italiano', planning: 'Pianificazione', finalization: 'Ultimi ritocchi', starting: 'Inizio partita',
      bans: 'Fase di ban', picks: 'Fase di scelta', coach: 'Coach', patch: 'Patch', player: 'Giocatore', blue: 'BLU', red: 'ROSSO',
      roles: ['Top', 'Giungla', 'Mid', 'ADC', 'Supporto'] },
    { code: 'pt_BR', name: 'Português (Brasil)', planning: 'Planejamento', finalization: 'Ajustes finais', starting: 'Iniciando',
      bans: 'Fase de banimentos', picks: 'Fase de escolhas', coach: 'Técnico', patch: 'Patch', player: 'Jogador', blue: 'AZUL', red: 'VERMELHO',
      roles: ['Topo', 'Selva', 'Meio', 'Atirador', 'Suporte'] },
    { code: 'ru_RU', name: 'Русский', planning: 'Планирование', finalization: 'Финальная подготовка', starting: 'Начало игры',
      bans: 'Фаза банов', picks: 'Фаза выбора', coach: 'Тренер', patch: 'Патч', player: 'Игрок', blue: 'СИНИЕ', red: 'КРАСНЫЕ',
      roles: ['Топ', 'Лес', 'Мид', 'Бот', 'Поддержка'] },
    { code: 'tr_TR', name: 'Türkçe', planning: 'Planlama', finalization: 'Son düzenlemeler', starting: 'Oyun başlıyor',
      bans: 'Yasaklama aşaması', picks: 'Seçim aşaması', coach: 'Koç', patch: 'Yama', player: 'Oyuncu', blue: 'MAVİ', red: 'KIRMIZI',
      roles: ['Üst', 'Orman', 'Orta', 'Alt', 'Destek'] },
    { code: 'pl_PL', name: 'Polski', planning: 'Planowanie', finalization: 'Ostatnie poprawki', starting: 'Start gry',
      bans: 'Faza banów', picks: 'Faza wyboru', coach: 'Trener', patch: 'Patch', player: 'Gracz', blue: 'NIEBIESCY', red: 'CZERWONI',
      roles: ['Góra', 'Dżungla', 'Środek', 'Dół', 'Wsparcie'] },
    { code: 'cs_CZ', name: 'Čeština', planning: 'Plánování', finalization: 'Poslední úpravy', starting: 'Začátek hry',
      bans: 'Fáze zákazů', picks: 'Fáze výběru', coach: 'Trenér', patch: 'Patch', player: 'Hráč', blue: 'MODŘÍ', red: 'ČERVENÍ',
      roles: ['Horní', 'Džungle', 'Střed', 'Dolní', 'Podpora'] },
    { code: 'hu_HU', name: 'Magyar', planning: 'Tervezés', finalization: 'Utolsó simítások', starting: 'Indul a játék',
      bans: 'Kitiltási szakasz', picks: 'Választási szakasz', coach: 'Edző', patch: 'Patch', player: 'Játékos', blue: 'KÉK', red: 'PIROS',
      roles: ['Felső', 'Dzsungel', 'Középső', 'Alsó', 'Támogató'] },
    { code: 'ro_RO', name: 'Română', planning: 'Planificare', finalization: 'Ultimele ajustări', starting: 'Începe jocul',
      bans: 'Faza de interdicții', picks: 'Faza de alegere', coach: 'Antrenor', patch: 'Patch', player: 'Jucător', blue: 'ALBAȘTRII', red: 'ROȘII',
      roles: ['Sus', 'Junglă', 'Mijloc', 'Jos', 'Suport'] },
    { code: 'el_GR', name: 'Ελληνικά', planning: 'Σχεδιασμός', finalization: 'Τελικές ρυθμίσεις', starting: 'Έναρξη αγώνα',
      bans: 'Φάση αποκλεισμών', picks: 'Φάση επιλογής', coach: 'Προπονητής', patch: 'Patch', player: 'Παίκτης', blue: 'ΜΠΛΕ', red: 'ΚΟΚΚΙΝΟΙ',
      roles: ['Πάνω', 'Ζούγκλα', 'Μέση', 'Κάτω', 'Υποστήριξη'] },
    { code: 'vi_VN', name: 'Tiếng Việt', planning: 'Lên chiến thuật', finalization: 'Chuẩn bị cuối', starting: 'Bắt đầu trận',
      bans: 'Giai đoạn cấm', picks: 'Giai đoạn chọn', coach: 'HLV', patch: 'Phiên bản', player: 'Tuyển thủ', blue: 'XANH', red: 'ĐỎ',
      roles: ['Đường trên', 'Đi rừng', 'Đường giữa', 'Xạ thủ', 'Hỗ trợ'] },
    { code: 'th_TH', name: 'ไทย', planning: 'วางแผน', finalization: 'เตรียมพร้อมครั้งสุดท้าย', starting: 'เริ่มเกม',
      bans: 'ช่วงแบน', picks: 'ช่วงเลือก', coach: 'โค้ช', patch: 'แพตช์', player: 'ผู้เล่น', blue: 'ฝั่งน้ำเงิน', red: 'ฝั่งแดง',
      roles: ['ท็อป', 'ป่า', 'มิด', 'บอท', 'ซัพพอร์ต'] },
    { code: 'id_ID', name: 'Bahasa Indonesia', planning: 'Perencanaan', finalization: 'Persiapan akhir', starting: 'Game dimulai',
      bans: 'Fase ban', picks: 'Fase pick', coach: 'Pelatih', patch: 'Patch', player: 'Pemain', blue: 'BIRU', red: 'MERAH',
      roles: ['Top', 'Jungle', 'Mid', 'Bot', 'Support'] },
    { code: 'ar_AE', name: 'العربية', planning: 'التخطيط', finalization: 'التجهيز النهائي', starting: 'بدء المباراة',
      bans: 'مرحلة الحظر', picks: 'مرحلة الاختيار', coach: 'المدرب', patch: 'التحديث', player: 'لاعب', blue: 'الأزرق', red: 'الأحمر',
      roles: ['الأعلى', 'الغابة', 'الوسط', 'الأسفل', 'الدعم'] },
  ];
  const DEFAULT = 'es_ES';
  const byCode = Object.fromEntries(LANGS.map(l => [l.code, l]));
  const get = code => byCode[code] || byCode[DEFAULT];
  const api = { LANGS, DEFAULT, get };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.DraftI18n = api;
})();
