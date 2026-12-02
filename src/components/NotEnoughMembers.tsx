/** 抽選対象が2人未満のときの案内 (ドラム / スロット / ルーレット共通) */
export function NotEnoughMembers() {
  return (
    <div className="py-12 text-center">
      <p className="text-lg text-slate-400">抽選対象のメンバーを2人以上にしてください</p>
      <p className="mt-2 text-sm text-slate-600">
        下の「抽選対象」パネルで選ぶか、「メンバー」タブから追加できます
      </p>
    </div>
  );
}
