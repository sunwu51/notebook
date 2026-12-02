import {YearsTabs, Item} from './components/YearsTabs'
import Details from "./components/Details";
import { globSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter'
import Link from "next/link";

// Limit file tracing to article sources instead of scanning the repository root.
const articleFiles = globSync([
  '[0-9][0-9].[0-9]/*.{md,mdx}',
  '[0-9][0-9].[0-9][0-9]/*.{md,mdx}',
]);

const posts = articleFiles.map((file) => {
  const [month, filename] = file.split(path.sep);
  const { data: frontmatter } = matter(readFileSync(file, 'utf8'));
  const tags = typeof frontmatter.tags === 'string'
    ? frontmatter.tags.split(',').map(tag => tag.trim()).filter(Boolean)
    : Array.isArray(frontmatter.tags) ? frontmatter.tags : [];
  const createTime = frontmatter.date ? frontmatter.date.getTime() : statSync(file).birthtimeMs;
  return { slug: filename.replace(/\.mdx?$/, ''), month, tags, createTime };
}).sort((a, b) => a.createTime - b.createTime);
var year2Month = {}, month2Posts = {};
posts.forEach(({ slug, month, tags }) => {
  const year = '20' + month.substring(0, 2);
  year2Month[year] = year2Month[year] || []; year2Month[year].push(month);
  year2Month[year] = [...new Set(year2Month[year])].sort((a, b) => (a.split('.')[1] - b.split('.')[1]));
  month2Posts[month] = month2Posts[month] || []; month2Posts[month].push({slug, tags});
});
var years = Object.keys(year2Month).sort((a, b) => b - a)
// 最近的一年，月份反排序
if (years.length) year2Month[years[0]].sort((a, b) => (b.split('.')[1] - a.split('.')[1]));

export default function Home() {
  return (
    <main className="flex  flex-col items-center">
      <div className="flex flex-col items-center justify-center">
        <h1>
          hi, 欢迎来到我的博客(笔记)
        </h1>
      </div>
      <div className="flex flex-col items-center justify-center w-full">
        <YearsTabs>
          {
            years.map(year => (
              <Item key={year} title={year}>
                {year2Month[year].map(month =>
                  <div key={month} className="p-4 my-2 wave">
                    <Details btnClassName="text-xl font-600" title={month} defaultSelected={true}>
                      {
                        month2Posts[month].map(({slug, tags}) => (
                          <div key={slug} className="mb-2">
                            <Link style={{padding:0}} href={"/blog/" + month + "/" + slug}>{slug}</Link>
                            { tags && tags.length > 0 &&  <div className="mt-[-16px]">{
                              tags.map(tag => (                            
                                <span key={tag} className=" bg-gray-900 text-white px-2 py-1 rounded-md mr-1 text-[0.7rem]">
                                  {tag}
                                </span>
                              ))
                            }</div>}
                          </div>
                        ))
                      }
                    </Details>
                  </div>
                )}
              </Item>
            ))
          }
        </YearsTabs>
      </div>
    </main >
  );
}
