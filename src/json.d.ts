// Large data files are typed where they are read, which keeps type checking fast.
declare module "*.json" {
  const value: unknown;
  export default value;
}
declare module "*.css";
