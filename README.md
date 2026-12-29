# TomoCity

A physics-guided agent for urban TomoSAR simulation and dataset generation.

[Project website and interactive demo](https://sihaodong.github.io/TomoCity/)

TomoCity turns a request for a 3D reconstruction into a radar acquisition plan. It checks scene coverage, simulates observations and reconstructs the scene. When the plan changes, it reuses intermediate results that remain valid.

[![Figure 2. TomoCity plans a radar acquisition, simulates observations and reconstructs Hong Kong Stadium. Dashed arrows show which results can be reused.](assets/Fig2_EN.png)](assets/Fig2_EN.png)

*Figure 2. Task planning and selective recomputation in TomoCity. The Hong Kong Stadium example follows a request from scene selection to a TomoSAR point cloud.*

## Interactive demo

Explore the Tai Po point cloud in 3D and compare optical and simulated radar imagery of the same neighborhood in Hong Kong. The project site also compares imagery and point clouds from Tokyo.

## Code and data availability

We will release the TomoCity code and the TomoCity-3D dataset after the paper is accepted, subject to the licenses of the source data.

论文录用后，我们将按源数据许可开放 TomoCity 代码和 TomoCity-3D 数据集。

## Team

Sihao Dong, Tao Lai and Haifeng Huang  
Spatial Information Perception Laboratory  
[School of Electronics and Communication Engineering](https://sece.sysu.edu.cn/), Sun Yat-sen University

## Credits

Figure 2 is from the TomoCity project. Hong Kong scene data are adapted from the Hong Kong SAR Government, Lands Department ([Open3Dhk](https://3d.map.gov.hk/mapviewer/app/download-api/), [GeoData Store](https://geodata.gov.hk/)). The Government and the respective rights holders retain rights in the source data.
