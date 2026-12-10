export default function sum(a, b) {
    if (a < 0 && b < 0) {
        return -(Math.abs(a) + Math.abs(b));
    } else if (a < 0) {
        return b - Math.abs(a);
    } else if (b < 0) {
        return a - Math.abs(b);
    } else {
        return a + b;
    }
}
