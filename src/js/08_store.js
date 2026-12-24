/* ============================================================
 * One-time purchase: "buy once, all ads off" (Google Play product remove_ads).
 * Shared by the Maximasoft web games; self-contained dialog in the phone's language.
 * ============================================================ */
const NoAds = (() => {
  const TX = {
    en: ['Buy once, turn off all ads', 'One payment. Every ad gone, forever.', 'No banner and no full-screen ads', 'Rewards arrive without watching a video', 'Not a subscription, you never pay again', 'Buy once', 'Restore purchase', 'Close', 'All ads are off. Thank you!', 'Payment pending. Ads turn off once it clears.', 'Google Play is not available right now. Please try again later.', 'No earlier purchase found on this Google account.', 'Purchased'],
    tr: ['1 kerelik satın al, tüm reklamları kapat', 'Tek ödeme. Bütün reklamlar kalıcı olarak kapanır.', 'Banner ve tam ekran reklam yok', 'Ödüller video izlemeden gelir', 'Abonelik değil, bir daha ödeme yok', '1 kerelik satın al', 'Satın almayı geri yükle', 'Kapat', 'Tüm reklamlar kapandı. Teşekkürler!', 'Ödeme bekleniyor. Onaylanınca reklamlar kapanır.', 'Google Play şu anda kullanılamıyor. Lütfen sonra tekrar dene.', 'Bu Google hesabında önceki satın alma bulunamadı.', 'Satın alındı'],
    es: ['Compra única: quita todos los anuncios', 'Un solo pago. Sin anuncios para siempre.', 'Sin banners ni anuncios a pantalla completa', 'Recompensas sin ver vídeos', 'No es una suscripción', 'Comprar una vez', 'Restaurar compra', 'Cerrar', 'Anuncios desactivados. ¡Gracias!', 'Pago pendiente. Los anuncios se quitarán al confirmarse.', 'Google Play no está disponible ahora. Inténtalo más tarde.', 'No hay compras anteriores en esta cuenta.', 'Comprado'],
    de: ['Einmal kaufen, alle Werbung aus', 'Eine Zahlung. Für immer werbefrei.', 'Keine Banner, keine Vollbildwerbung', 'Belohnungen ohne Video', 'Kein Abo, nie wieder zahlen', 'Einmal kaufen', 'Kauf wiederherstellen', 'Schließen', 'Alle Werbung ist aus. Danke!', 'Zahlung ausstehend. Danach verschwindet die Werbung.', 'Google Play ist gerade nicht verfügbar. Bitte später erneut versuchen.', 'Kein früherer Kauf in diesem Konto gefunden.', 'Gekauft'],
    fr: ['Achat unique : plus aucune pub', 'Un seul paiement. Sans pub pour toujours.', 'Ni bannière ni pub plein écran', 'Récompenses sans regarder de vidéo', 'Pas un abonnement', 'Acheter une fois', "Restaurer l'achat", 'Fermer', 'Toutes les pubs sont désactivées. Merci !', 'Paiement en attente. Les pubs disparaîtront ensuite.', "Google Play n'est pas disponible. Réessaie plus tard.", 'Aucun achat trouvé sur ce compte.', 'Acheté'],
    pt: ['Compre uma vez, sem anúncios', 'Um pagamento. Sem anúncios para sempre.', 'Sem banners nem anúncios em tela cheia', 'Recompensas sem assistir a vídeos', 'Não é assinatura', 'Comprar uma vez', 'Restaurar compra', 'Fechar', 'Anúncios desativados. Obrigado!', 'Pagamento pendente. Os anúncios sairão após a confirmação.', 'O Google Play não está disponível agora. Tente mais tarde.', 'Nenhuma compra anterior nesta conta.', 'Comprado'],
    it: ['Un solo acquisto, via tutta la pubblicità', 'Un pagamento. Niente pubblicità per sempre.', 'Niente banner né annunci a schermo intero', 'Premi senza guardare video', 'Non è un abbonamento', 'Acquista una volta', 'Ripristina acquisto', 'Chiudi', 'Pubblicità disattivata. Grazie!', 'Pagamento in sospeso. Poi la pubblicità sparirà.', 'Google Play non è disponibile. Riprova più tardi.', 'Nessun acquisto precedente su questo account.', 'Acquistato'],
    ru: ['Одна покупка — вся реклама отключена', 'Один платёж. Без рекламы навсегда.', 'Нет баннеров и полноэкранной рекламы', 'Награды без просмотра видео', 'Это не подписка', 'Купить один раз', 'Восстановить покупку', 'Закрыть', 'Вся реклама отключена. Спасибо!', 'Платёж обрабатывается. Затем реклама исчезнет.', 'Google Play сейчас недоступен. Попробуйте позже.', 'Покупок на этом аккаунте не найдено.', 'Куплено'],
    ar: ['اشترِ مرة واحدة وأوقف كل الإعلانات', 'دفعة واحدة. بلا إعلانات إلى الأبد.', 'لا لافتات ولا إعلانات ملء الشاشة', 'المكافآت بدون مشاهدة فيديو', 'ليس اشتراكًا', 'شراء لمرة واحدة', 'استعادة الشراء', 'إغلاق', 'تم إيقاف كل الإعلانات. شكرًا!', 'الدفع معلّق. ستختفي الإعلانات بعد التأكيد.', 'Google Play غير متاح الآن. حاول لاحقًا.', 'لا توجد عملية شراء سابقة.', 'تم الشراء'],
    id: ['Beli sekali, semua iklan hilang', 'Satu kali bayar. Bebas iklan selamanya.', 'Tanpa banner dan iklan layar penuh', 'Hadiah tanpa menonton video', 'Bukan langganan', 'Beli sekali', 'Pulihkan pembelian', 'Tutup', 'Semua iklan dimatikan. Terima kasih!', 'Pembayaran tertunda. Iklan hilang setelah selesai.', 'Google Play sedang tidak tersedia. Coba lagi nanti.', 'Tidak ada pembelian sebelumnya.', 'Sudah dibeli'],
    hi: ['एक बार खरीदें, सभी विज्ञापन बंद', 'एक भुगतान. हमेशा के लिए विज्ञापन नहीं.', 'कोई बैनर या फ़ुल-स्क्रीन विज्ञापन नहीं', 'वीडियो देखे बिना इनाम', 'यह सदस्यता नहीं है', 'एक बार खरीदें', 'खरीदारी बहाल करें', 'बंद करें', 'सभी विज्ञापन बंद. धन्यवाद!', 'भुगतान लंबित है.', 'Google Play अभी उपलब्ध नहीं है.', 'कोई पिछली खरीदारी नहीं मिली.', 'खरीदा गया'],
    ja: ['一度の購入ですべての広告をオフ', '一回払いで、ずっと広告なし。', 'バナーも全画面広告もなし', '動画を見ずに報酬を獲得', '定期購入ではありません', '一度だけ購入', '購入を復元', '閉じる', 'すべての広告をオフにしました。ありがとう!', '支払い保留中です。完了後に広告が消えます。', 'Google Play を利用できません。後でお試しください。', '以前の購入が見つかりません。', '購入済み'],
    ko: ['한 번 구매로 모든 광고 끄기', '한 번 결제. 평생 광고 없음.', '배너와 전면 광고 없음', '동영상 없이 보상 받기', '구독이 아닙니다', '한 번 구매', '구매 복원', '닫기', '모든 광고가 꺼졌습니다. 감사합니다!', '결제 대기 중입니다. 완료되면 광고가 사라집니다.', 'Google Play를 사용할 수 없습니다. 나중에 다시 시도하세요.', '이전 구매가 없습니다.', '구매 완료'],
    zh: ['一次购买,关闭所有广告', '一次付款,永久无广告。', '没有横幅和全屏广告', '无需观看视频即可获得奖励', '不是订阅', '一次性购买', '恢复购买', '关闭', '所有广告已关闭。谢谢!', '付款处理中,完成后广告将消失。', 'Google Play 暂不可用,请稍后再试。', '未找到以前的购买记录。', '已购买'],
  };
  const A = window.Android, has = f => !!(A && typeof A[f] === 'function');
  let lang = () => (navigator.language || 'en'), root = null, last = '', changed = [];
  const tx = i => (TX[String(lang()).slice(0, 2).toLowerCase()] || TX.en)[i];
  const owned = () => { try { return has('adsRemoved') && !!A.adsRemoved(); } catch (e) { return false; } };
  const price = () => { try { return (has('removeAdsPrice') && A.removeAdsPrice()) || ''; } catch (e) { return ''; } };
  function build() {
    const st = document.createElement('style');
    st.textContent = '#noads{position:fixed;left:0;top:0;right:0;bottom:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(5,10,18,.72);font-family:inherit}#noads.on{display:flex}#noads .na{box-sizing:border-box;width:86%;max-width:360px;padding:22px 20px 16px;border-radius:22px;text-align:center;color:#18222e;background:linear-gradient(#ffffff,#e9eef5);box-shadow:0 18px 50px rgba(0,0,0,.55),inset 0 2px 0 #fff}#noads h3{margin:0 0 6px;font-size:21px;line-height:1.2;color:#14202c;text-shadow:none}#noads p{margin:0 0 12px;font-size:14px;line-height:1.35;color:#46556a}#noads ul{list-style:none;margin:0 0 14px;padding:0;text-align:start}#noads li{font-size:14px;line-height:1.35;padding:5px 0;color:#223044}#noads li:before{content:"\\2713";color:#17a05a;font-weight:900;margin:0 8px}#noads button{display:block;box-sizing:border-box;width:100%;border:0;font:inherit;border-radius:14px;padding:12px;margin:8px 0 0;font-size:15px;font-weight:700;color:#33445a;background:#d5dde8;cursor:pointer}#noads .buy{font-size:18px;color:#fff;background:linear-gradient(#2fc26e,#128a47);box-shadow:0 4px 0 #0c6635,inset 0 1px 0 rgba(255,255,255,.5)}#noads .buy:disabled{opacity:.75}#noads .msg{min-height:18px;font-size:13px;margin:10px 0 0;color:#9a4a00}';
    document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'noads';
    root.innerHTML = '<div class="na"><h3></h3><p></p><ul><li></li><li></li><li></li></ul><button class="buy"></button><button class="res"></button><button class="cls"></button><div class="msg"></div></div>';
    document.body.appendChild(root);
    const q = s => root.querySelector(s);
    q('.buy').onclick = () => { if (has('buyRemoveAds')) A.buyRemoveAds(); else say(10); };
    q('.res').onclick = () => { if (has('restorePurchases')) A.restorePurchases(); else say(10); };
    q('.cls').onclick = close;
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(e => root.addEventListener(e, ev => ev.stopPropagation()));
  }
  function say(i) { last = i < 0 ? '' : tx(i); if (root) root.querySelector('.msg').textContent = last; }
  function sync() {
    if (root) {
      const q = s => root.querySelector(s), own = owned(), p = price();
      q('h3').textContent = tx(0); q('p').textContent = tx(1); [].forEach.call(root.querySelectorAll('li'), (l, i) => l.textContent = tx(2 + i));
      q('.buy').textContent = own ? tx(12) + ' \u2713' : tx(5) + (p ? ' \u00b7 ' + p : ''); q('.buy').disabled = own; q('.res').style.display = own ? 'none' : ''; q('.res').textContent = tx(6); q('.cls').textContent = tx(7);
    }
    changed.forEach(f => f(owned()));
  }
  function open() { if (!root) build(); say(-1); sync(); root.classList.add('on'); }
  function close() { if (root) root.classList.remove('on'); }
  window.__onBilling = s => { if (s === 'owned') say(8); else if (s === 'pending') say(9); else if (s === 'error') say(10); else if (s === 'none') say(11); sync(); };
  return {
    owned, price, open, close, sync, get isOpen() { return !!root && root.classList.contains('on'); },
    label: () => tx(0), short: () => owned() ? tx(12) : tx(5), setLang(f) { lang = f; }, onChange(f) { changed.push(f); },
  };
})();
