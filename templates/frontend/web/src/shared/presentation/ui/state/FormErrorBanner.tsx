// 入力の誤りを、送らずに止めたことと合わせて出す。誤りが無ければ何も出さない。

export function FormErrorBanner({ messages }: { readonly messages: ReadonlyArray<string> }) {
  if (messages.length === 0) return null;
  return (
    <div role="alert">
      <p>入力に誤りがあります。保存していません</p>
      <ul>
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  );
}
