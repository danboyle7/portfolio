import { Bluetooth, Headphones, Keyboard } from "lucide-react";
import { useContext, type ReactNode } from "react";
import { MacSymbol } from "./DesktopIcons";
import { MacPreferences } from "./mac";
import { PhoneGlyph } from "./PhoneGlyph";
import styles from "./MacStatus.module.css";

export function Toggle({
  label,
  checked,
  onChange,
  icon,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: ReactNode;
}) {
  return (
    <button
      className={styles.toggle}
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      {icon}
      {label}
      <span />
    </button>
  );
}

export function DisplaySlider({
  brightness,
  onBrightness,
}: {
  brightness: number;
  onBrightness: (value: number) => void;
}) {
  const value = Math.round(brightness * 100) + "%";
  return (
    <label className={styles.slider}>
      <PhoneGlyph name="sun.max.fill" size={17} />
      <input
        type="range"
        aria-label="Brightness"
        min={0.5}
        max={1.5}
        step={0.05}
        value={brightness}
        aria-valuetext={value}
        title={value}
        onChange={(event) => onBrightness(event.target.valueAsNumber)}
      />
    </label>
  );
}

export function Connections({ bluetooth = false }: { bluetooth?: boolean }) {
  const {
    wifi,
    network,
    paired,
    bluetooth: enabled,
    change,
  } = useContext(MacPreferences)!;
  const label = bluetooth ? "Bluetooth" : "Wi-Fi";
  const active = bluetooth ? enabled : wifi;
  return (
    <>
      <Toggle
        label={label}
        checked={active}
        onChange={(on) => change(bluetooth ? { bluetooth: on } : { wifi: on })}
      />
      {active ? (
        <>
          <p className={styles.caption}>
            {bluetooth ? "My Devices" : "Known Networks"}
          </p>
          {bluetooth
            ? ["iPhone", "AirPods Pro", "Magic Keyboard"].map((name, index) => {
                const connected = paired.includes(name);
                return (
                  <button
                    className={styles.device}
                    key={name}
                    aria-pressed={connected}
                    onClick={() =>
                      change({
                        paired: connected
                          ? paired.filter((device) => device !== name)
                          : [...paired, name],
                      })
                    }
                  >
                    <span>
                      {index === 0 ? (
                        <PhoneGlyph name="iphone" size={18} />
                      ) : index === 1 ? (
                        <Headphones size={16} />
                      ) : (
                        <Keyboard size={17} />
                      )}
                    </span>
                    {name}
                    <small>{connected ? "Connected" : "Connect"}</small>
                  </button>
                );
              })
            : ["Byte Club", "Workshop"].map((name) => (
                <button
                  className={styles.device}
                  key={name}
                  aria-pressed={network === name}
                  onClick={() => change({ network: name })}
                >
                  <span>
                    <MacSymbol name="wifi" />
                  </span>
                  {name}
                  <small>
                    {network === name && (
                      <PhoneGlyph name="checkmark" size={15} />
                    )}
                    <PhoneGlyph name="lock.fill" size={13} />
                  </small>
                </button>
              ))}
        </>
      ) : (
        <p className={styles.caption}>{label} is off</p>
      )}
    </>
  );
}

export function BluetoothIcon() {
  return <Bluetooth size={18} strokeWidth={2.25} />;
}
