import { InfoPage, infoMetadata } from "@/components/layout/InfoPage";
import { ClearSavedData } from "@/components/layout/ClearSavedData";
import { PREFS_KEY } from "@/lib/storage/keys";

export const metadata = infoMetadata(
  "/privacy",
  "Privacy",
  "CarMetric runs its calculations in your browser. No account, no input values sent to a server, and only display preferences stored locally.",
);

export default function Page() {
  return (
    <InfoPage
      title="Privacy"
      lead={<p>The short version: the numbers you type never leave your device.</p>}
    >
      <h2>What happens to your inputs</h2>
      <p>
        Every calculation runs in your browser with JavaScript. Distances, prices, loan amounts and
        every other value you enter are not sent to CarMetric or anyone else, and they are not saved
        — reload the page and they are gone.
      </p>
      <p>
        When you choose a car make, your browser downloads that make’s consumption file from this
        site. The host can therefore see which make’s file was requested, but not the model, the
        year or anything you type.
      </p>

      <h2>What is stored in your browser</h2>
      <p>
        CarMetric saves three display preferences in your browser’s local storage, under the key{" "}
        <code>{PREFS_KEY}</code>:
      </p>
      <ul>
        <li>theme (dark or light),</li>
        <li>unit system (metric or US),</li>
        <li>currency code (for example EUR).</li>
      </ul>
      <p>
        This data stays on your device and is not used to identify you. Your browser locale is read
        locally to suggest a default currency and unit system; CarMetric never uses your IP address
        or location to do this.
      </p>
      <ClearSavedData />

      <h2>Accounts, cookies and tracking</h2>
      <ul>
        <li>There are no accounts, logins or forms that collect personal data.</li>
        <li>
          CarMetric sets no cookies of its own and includes no advertising or tracking scripts.
        </li>
        <li>
          Analytics are currently disabled. If they are enabled in future, they will record only
          which calculator was used — never the values you enter — and this page will be updated to
          name the provider first.
        </li>
      </ul>

      <h2>Hosting</h2>
      <p>
        Like any website, the hosting provider receives standard technical request data (such as IP
        address and browser type) when pages are delivered. This is handled by the host under its
        own privacy policy and does not include anything you type into the calculators.
      </p>
    </InfoPage>
  );
}
