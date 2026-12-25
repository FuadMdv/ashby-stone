import { dollars } from "@/lib/price";
import type { Price } from "@/lib/types";

/** Every line of a price and the total they add up to. */
export function PriceTable({ price }: { price: Price }) {
  return (
    <table className="price-table">
      <tbody>
        {price.lines.map((line) => (
          <tr key={line.label}>
            <th scope="row">{line.label}<small>{line.detail}</small></th>
            <td>{dollars(line.cents)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total</th>
          <td>{dollars(price.totalCents)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
